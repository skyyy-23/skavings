<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAccountRequest;
use App\Http\Requests\UpdateAccountRequest;
use App\Http\Resources\AccountResource;
use App\Models\Account;
use App\Services\AccountBalanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AccountController extends Controller
{
    public function __construct(private readonly AccountBalanceService $balances) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Account::class);

        $accounts = $request->user()
            ->accounts()
            ->when(! $request->boolean('include_archived'), fn ($query) => $query->where('is_active', true))
            ->withSum(['transactions as income_total' => fn ($query) => $query->where('type', 'income')], 'amount')
            ->withSum(['transactions as expense_total' => fn ($query) => $query->where('type', 'expense')], 'amount')
            ->withSum(['transactions as transfer_in_total' => fn ($query) => $query->where('type', 'transfer_in')], 'amount')
            ->withSum(['transactions as transfer_out_total' => fn ($query) => $query->where('type', 'transfer_out')], 'amount')
            ->orderByDesc('is_active')
            ->orderBy('name')
            ->get();

        return AccountResource::collection($this->balances->attachCurrentBalances($accounts));
    }

    public function store(StoreAccountRequest $request): JsonResponse
    {
        $account = new Account($request->safe()->only([
            'name',
            'type',
            'opening_balance',
            'currency',
            'description',
        ]));
        $account->user_id = $request->user()->id;
        $account->is_active = true;
        $account->save();

        return (new AccountResource($this->balances->attachCurrentBalance($account)))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Account $account): AccountResource
    {
        $this->authorize('view', $account);

        return new AccountResource($this->balances->attachCurrentBalance($account));
    }

    public function update(UpdateAccountRequest $request, Account $account): AccountResource
    {
        $account->fill($request->safe()->only([
            'name',
            'type',
            'opening_balance',
            'currency',
            'description',
        ]));
        $account->save();

        return new AccountResource($this->balances->attachCurrentBalance($account->refresh()));
    }

    public function archive(Account $account): AccountResource
    {
        $this->authorize('archive', $account);

        $account->is_active = false;
        $account->save();

        return new AccountResource($this->balances->attachCurrentBalance($account->refresh()));
    }
}
