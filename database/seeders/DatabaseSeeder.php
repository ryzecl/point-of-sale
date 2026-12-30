<?php

namespace Database\Seeders;

use App\Modules\Catalog\Database\Seeders\CategorySeeder;
use App\Modules\Catalog\Database\Seeders\ItemSeeder;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            RolePermissionSeeder::class,
            CategorySeeder::class,
            ItemSeeder::class,
        ]);
    }
}
