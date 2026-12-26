<?php

namespace App\Http\Requests;

use App\Models\SavingsGoal;
use Illuminate\Foundation\Http\FormRequest;

class StoreSavingsGoalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', SavingsGoal::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'target_amount' => ['required', 'numeric', 'gt:0', 'decimal:0,2', 'regex:/^\d+(\.\d{1,2})?$/'],
            'target_date' => ['nullable', 'date'],
        ];
    }
}
