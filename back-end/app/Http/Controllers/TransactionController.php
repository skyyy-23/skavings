<?php

namespace App\Http\Controllers;

use App\Http\Requests\IndexTransactionRequest;
use App\Http\Requests\StoreTransactionRequest;
use App\Http\Requests\UpdateTransactionRequest;
use App\Http\Resources\TransactionResource;
use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use App\Services\TransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class TransactionController extends Controller
{
    public function __construct(private readonly TransactionService $transactions) {}

    public function index(IndexTransactionRequest $request): AnonymousResourceCollection
    {
        $filters = $request->safe()->only([
            'type',
            'account_id',
            'category_id',
            'date_from',
            'date_to',
            'search',
            'sort',
            'per_page',
        ]);

        $this->assertOwnedFilters($request->user()->id, $filters);

        return TransactionResource::collection(
            $this->transactions->paginateFor($request->user(), $filters),
        );
    }

    public function store(StoreTransactionRequest $request): JsonResponse
    {
        $transaction = $this->transactions->create(
            $request->user(),
            $request->safe()->only([
                'account_id',
                'category_id',
                'type',
                'amount',
                'description',
                'transaction_date',
            ]),
        );

        return (new TransactionResource($transaction))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Transaction $transaction): TransactionResource
    {
        $this->authorize('view', $transaction);

        return new TransactionResource($transaction->load(['account', 'category', 'transfer']));
    }

    public function update(UpdateTransactionRequest $request, Transaction $transaction): TransactionResource
    {
        return new TransactionResource(
            $this->transactions->update(
                $transaction,
                $request->safe()->only([
                    'account_id',
                    'category_id',
                    'type',
                    'amount',
                    'description',
                    'transaction_date',
                ]),
            ),
        );
    }

    public function destroy(Transaction $transaction): JsonResponse
    {
        $this->authorize('delete', $transaction);

        $this->transactions->delete($transaction);

        return response()->json([
            'message' => 'Transaction deleted.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function assertOwnedFilters(int $userId, array $filters): void
    {
        if (isset($filters['account_id'])) {
            $ownsAccount = Account::query()
                ->where('user_id', $userId)
                ->whereKey($filters['account_id'])
                ->exists();

            if (! $ownsAccount) {
                throw ValidationException::withMessages([
                    'account_id' => ['The selected account is invalid.'],
                ]);
            }
        }

        if (isset($filters['category_id'])) {
            $visibleCategory = Category::query()
                ->whereKey($filters['category_id'])
                ->where(function ($query) use ($userId): void {
                    $query->whereNull('user_id')->orWhere('user_id', $userId);
                })
                ->exists();

            if (! $visibleCategory) {
                throw ValidationException::withMessages([
                    'category_id' => ['The selected category is invalid.'],
                ]);
            }
        }
    }
}
