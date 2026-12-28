<?php

namespace App\Models;

use Database\Factories\TransferFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Transfer extends Model
{
    /** @use HasFactory<TransferFactory> */
    use HasFactory;

    public const STATUSES = ['completed', 'reversed'];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'amount',
        'description',
        'transfer_date',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'transfer_date' => 'datetime',
            'reversed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function fromAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'from_account_id');
    }

    public function toAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'to_account_id');
    }

    public function savingsGoal(): BelongsTo
    {
        return $this->belongsTo(SavingsGoal::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function savingsContribution(): HasOne
    {
        return $this->hasOne(SavingsContribution::class);
    }

    public function resolveRouteBinding($value, $field = null)
    {
        return $this->where('user_id', auth()->id())
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->firstOrFail();
    }
}
