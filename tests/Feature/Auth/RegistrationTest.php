<?php

test('public registration is disabled for staff accounts', function () {
    $this->get('/register')->assertNotFound();
    $this->post('/register', [
        'name' => 'Unapproved User',
        'email' => 'unapproved@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ])->assertNotFound();

    $this->assertGuest();
    $this->assertDatabaseMissing('users', ['email' => 'unapproved@example.com']);
});
