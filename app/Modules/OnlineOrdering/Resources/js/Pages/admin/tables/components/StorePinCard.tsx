import { router } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
export default function StorePinCard({
    storePin,
}: {
    storePin: { code: string; required: boolean };
}) {
    const handleRotatePin = () => {
        router.post(
            '/online-ordering/pin/rotate',
            {},
            { preserveScroll: true },
        );
    };

    return (
        <Card className="border border-border bg-card surface-ring">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">
                            Today&apos;s Store Order PIN
                        </p>
                        <Badge
                            className={
                                storePin.required
                                    ? 'border border-emerald-200 bg-emerald-100 font-mono text-[10px] text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'border border-border bg-zinc-100 font-mono text-[10px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                            }
                        >
                            {storePin.required
                                ? 'PIN Enforced'
                                : 'PIN Optional'}
                        </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Display this code at the counter or table board so only
                        seated guests can place orders. Toggle enforcement in
                        App Settings -&gt; Feature Modules.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <span className="rounded-lg border border-border bg-muted px-4 py-2 font-mono text-2xl font-bold tracking-[0.25em] text-foreground tabular-nums">
                        {storePin.code}
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleRotatePin}
                        className="min-h-11 gap-2"
                    >
                        <RefreshCw className="size-4" aria-hidden="true" />
                        Rotate PIN
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
