<?php

namespace App\Models;

use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    public const TYPES = ['income', 'expense'];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'type',
        'icon',
        'color',
        'is_active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    public function isSystem(): bool
    {
        return $this->user_id === null;
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return $query->where(function (Builder $builder) use ($user): void {
            $builder->whereNull('user_id')->orWhere('user_id', $user->id);
        });
    }

    public function resolveRouteBinding($value, $field = null)
    {
        return $this->visibleTo(auth()->user())
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->firstOrFail();
    }
}
