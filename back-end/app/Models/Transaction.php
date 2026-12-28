<?php

namespace App\Models;

use Database\Factories\TransactionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    /** @use HasFactory<TransactionFactory> */
    use HasFactory;

    public const TYPES = ['income', 'expense'];

    public const TRANSFER_TYPES = ['transfer_in', 'transfer_out'];

    public const ALL_TYPES = ['income', 'expense', 'transfer_in', 'transfer_out'];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'account_id',
        'category_id',
        'type',
        'amount',
        'description',
        'transaction_date',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'transaction_date' => 'date',
            'is_reversal' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function transfer(): BelongsTo
    {
        return $this->belongsTo(Transfer::class);
    }

    public function isTransferEntry(): bool
    {
        return $this->transfer_id !== null;
    }

    public function resolveRouteBinding($value, $field = null)
    {
        return $this->where('user_id', auth()->id())
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->firstOrFail();
    }
}
