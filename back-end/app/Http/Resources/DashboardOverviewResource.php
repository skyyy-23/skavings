<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardOverviewResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'total_balance' => $this['total_balance'],
            'total_income' => $this['total_income'],
            'total_expenses' => $this['total_expenses'],
            'net_cash_flow' => $this['net_cash_flow'],
            'period' => $this['period'],
            'income_expense_trend' => $this['income_expense_trend'],
            'expense_breakdown' => $this['expense_breakdown'],
            'accounts' => AccountResource::collection($this['accounts'])->resolve(),
            'recent_transactions' => TransactionResource::collection($this['recent_transactions'])->resolve(),
        ];
    }
}
