<?php

namespace App\Contracts;

use Illuminate\Mail\Mailable;

interface TransactionalMailer
{
    public function ready(): bool;

    public function send(string $email, Mailable $message): void;
}
