<?php

namespace App\Http\Requests;

use App\Services\DashboardService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class DashboardOverviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'period' => ['sometimes', 'string', Rule::in(DashboardService::PRESETS)],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $period = $this->input('period');
            $from = $this->input('from');
            $to = $this->input('to');

            if ($period === 'custom' && (! $from || ! $to)) {
                $validator->errors()->add('from', 'A custom period requires both from and to dates.');
            }

            if (($from && ! $to) || ($to && ! $from)) {
                $validator->errors()->add('from', 'Both from and to dates are required for a custom range.');
            }
        });
    }
}
