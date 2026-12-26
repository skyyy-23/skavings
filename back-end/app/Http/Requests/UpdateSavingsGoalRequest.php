<?php

namespace App\Http\Requests;

use App\Models\SavingsGoal;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSavingsGoalRequest extends FormRequest
{
    public function authorize(): bool
    {
        $goal = $this->route('savings_goal');

        return $goal instanceof SavingsGoal
            && ($this->user()?->can('update', $goal) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'target_amount' => ['sometimes', 'required', 'numeric', 'gt:0', 'decimal:0,2', 'regex:/^\d+(\.\d{1,2})?$/'],
            'target_date' => ['nullable', 'date'],
        ];
    }
}
