<?php

namespace App\Modules\Catalog\Database\Seeders;

use App\Modules\Catalog\Models\Item;
use Illuminate\Database\Seeder;

class ItemSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Item::factory(30)->create();
    }
}
