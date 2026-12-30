<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            [
                'name' => config('user.superadmin.name'),
                'email' => config('user.superadmin.email'),
                'password' => config('user.superadmin.password'),
            ],
            [
                'name' => config('user.admin.name'),
                'email' => config('user.admin.email'),
                'password' => config('user.admin.password'),
            ],
            [
                'name' => 'cashier',
                'email' => 'cashier@gmail.com',
                'password' => 'password',
            ],
            [
                'name' => 'chef',
                'email' => 'chef@gmail.com',
                'password' => 'password',
            ],
        ];

        foreach ($users as $user) {
            User::firstOrCreate(
                ['email' => strtolower($user['email'])],
                [
                    'name' => $user['name'],
                    'password' => $user['password'],
                ]
            );
        }
    }
}
