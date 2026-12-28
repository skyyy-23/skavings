<?php

namespace App\Http\Controllers;

use App\Http\Requests\IndexTransferRequest;
use App\Http\Requests\StoreTransferRequest;
use App\Http\Resources\TransferResource;
use App\Models\Account;
use App\Models\Transfer;
use App\Services\AccountBalanceService;
use App\Services\TransferService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class TransferController extends Controller
{
    public function __construct(
        private readonly TransferService $transfers,
        private readonly AccountBalanceService $balances,
    ) {}

    public function index(IndexTransferRequest $request): AnonymousResourceCollection
    {
        $filters = $request->safe()->only([
            'from_account_id',
            'to_account_id',
            'start_date',
            'end_date',
            'status',
            'search',
            'per_page',
        ]);

        $this->assertOwnedAccountFilters($request->user()->id, $filters);

        return TransferResource::collection(
            $this->transfers->paginateFor($request->user(), $filters),
        );
    }

    public function summary(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Transfer::class);

        return response()->json([
            'data' => $this->transfers->summaryFor($request->user()),
        ]);
    }

    public function store(StoreTransferRequest $request): JsonResponse
    {
        $transfer = $this->transfers->create(
            $request->user(),
            $request->safe()->only([
                'from_account_id',
                'to_account_id',
                'amount',
                'transfer_date',
                'description',
                'savings_goal_id',
                'idempotency_key',
            ]),
        );

        return (new TransferResource($transfer))
            ->additional([
                'balances' => $this->accountBalances($transfer),
            ])
            ->response()
            ->setStatusCode($transfer->wasRecentlyCreated ? 201 : 200);
    }

    public function show(Transfer $transfer): TransferResource
    {
        $this->authorize('view', $transfer);

        return new TransferResource($this->transfers->show($transfer));
    }

    public function reverse(Transfer $transfer): JsonResponse
    {
        $this->authorize('reverse', $transfer);

        $reversed = $this->transfers->reverse($transfer);

        return (new TransferResource($reversed))
            ->additional([
                'balances' => $this->accountBalances($reversed),
            ])
            ->response();
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function assertOwnedAccountFilters(int $userId, array $filters): void
    {
        foreach (['from_account_id', 'to_account_id'] as $field) {
            if (! isset($filters[$field])) {
                continue;
            }

            $ownsAccount = Account::query()
                ->where('user_id', $userId)
                ->whereKey($filters[$field])
                ->exists();

            if (! $ownsAccount) {
                throw ValidationException::withMessages([
                    $field => ['The selected account is invalid.'],
                ]);
            }
        }
    }

    /**
     * @return array<string, string>
     */
    private function accountBalances(Transfer $transfer): array
    {
        $transfer->loadMissing(['fromAccount', 'toAccount']);

        return [
            'from_account' => $this->balances->currentBalance($transfer->fromAccount),
            'to_account' => $this->balances->currentBalance($transfer->toAccount),
        ];
    }
}
