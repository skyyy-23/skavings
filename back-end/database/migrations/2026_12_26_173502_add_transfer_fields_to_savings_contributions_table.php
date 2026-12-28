<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('savings_contributions', function (Blueprint $table) {
            $table->foreignId('transfer_id')->nullable()->after('savings_goal_id')->constrained('transfers')->nullOnDelete();
            $table->timestamp('reversed_at')->nullable()->after('note');
            $table->unique('transfer_id');
        });
    }

    public function down(): void
    {
        Schema::table('savings_contributions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('transfer_id');
            $table->dropColumn('reversed_at');
        });
    }
};
