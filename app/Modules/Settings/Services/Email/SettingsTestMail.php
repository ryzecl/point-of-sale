<?php

namespace App\Modules\Settings\Services\Email;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class SettingsTestMail extends Mailable
{
    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Point of Sale email test');
    }

    public function content(): Content
    {
        return new Content(htmlString: '<p>This message confirms that your Point of Sale application can send email.</p>');
    }
}
