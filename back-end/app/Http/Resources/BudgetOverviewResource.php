<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BudgetOverviewResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'month' => $this['month'],
            'year' => $this['year'],
            'timezone' => $this['timezone'],
            'total_budget' => $this['total_budget'],
            'total_spent' => $this['total_spent'],
            'total_remaining' => $this['total_remaining'],
            'categories_over_budget' => $this['categories_over_budget'],
            'percentage_used' => $this['percentage_used'],
            'budgets' => BudgetResource::collection($this['budgets'])->resolve(),
        ];
    }
}
