<?php

namespace App\Http\Requests;

use App\Models\Transaction;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $transaction = $this->route('transaction');

        return $transaction instanceof Transaction
            && ($this->user()?->can('update', $transaction) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'account_id' => ['sometimes', 'required', 'integer'],
            'category_id' => ['sometimes', 'required', 'integer'],
            'type' => ['sometimes', 'required', 'string', Rule::in(Transaction::TYPES)],
            'amount' => ['sometimes', 'required', 'numeric', 'gt:0', 'decimal:0,2', 'regex:/^\d+(\.\d{1,2})?$/'],
            'description' => ['nullable', 'string', 'max:255'],
            'transaction_date' => ['sometimes', 'required', 'date'],
        ];
    }
}
