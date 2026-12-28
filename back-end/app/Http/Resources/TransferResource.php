<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TransferResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference_number' => $this->reference_number,
            'from_account_id' => $this->from_account_id,
            'to_account_id' => $this->to_account_id,
            'savings_goal_id' => $this->savings_goal_id,
            'amount' => $this->amount,
            'description' => $this->description,
            'transfer_date' => $this->transfer_date?->timezone('Asia/Manila')->toDateString(),
            'status' => $this->status,
            'reversed_at' => $this->reversed_at,
            'from_account' => $this->whenLoaded('fromAccount', fn () => $this->accountPayload($this->fromAccount)),
            'to_account' => $this->whenLoaded('toAccount', fn () => $this->accountPayload($this->toAccount)),
            'savings_goal' => $this->whenLoaded('savingsGoal', fn () => $this->savingsGoal ? [
                'id' => $this->savingsGoal->id,
                'name' => $this->savingsGoal->name,
                'status' => $this->savingsGoal->status,
            ] : null),
            'savings_contribution' => $this->whenLoaded('savingsContribution', fn () => $this->savingsContribution
                ? (new SavingsContributionResource($this->savingsContribution))->resolve()
                : null),
            'ledger_entries' => TransactionResource::collection($this->whenLoaded('transactions')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }

    /**
     * @return array<string, mixed>|null
     */
    private function accountPayload(mixed $account): ?array
    {
        if (! $account) {
            return null;
        }

        return [
            'id' => $account->id,
            'name' => $account->name,
            'type' => $account->type,
            'currency' => $account->currency,
            'is_active' => $account->is_active,
        ];
    }
}
