<?php

namespace App\Modules\OnlineOrdering\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class VerificationCode extends Mailable
{
    public function __construct(
        public readonly string $code,
        public readonly string $purpose,
        public readonly int $expiresAt,
        public readonly string $storeName,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Kode verifikasi '.$this->storeName);
    }

    public function content(): Content
    {
        return new Content(view: 'online-ordering::mail.verification-code');
    }
}
