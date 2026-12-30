import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { CheckoutFields } from '../use-checkout';

interface Props {
    data: CheckoutFields;
    setData: <K extends keyof CheckoutFields>(
        key: K,
        value: CheckoutFields[K],
    ) => void;
    tableNumber: number | null;
    requireStorePin: boolean;
}

export default function CustomerForm({
    data,
    setData,
    tableNumber,
    requireStorePin,
}: Props) {
    return (
        <section className="space-y-5">
            <h2 className="text-lg font-semibold">Order details</h2>
            {tableNumber !== null ? (
                <p className="font-medium">Dine-in at table {tableNumber}</p>
            ) : (
                <fieldset className="grid grid-cols-2 gap-3">
                    <legend className="mb-2 text-sm font-medium">
                        Order type
                    </legend>
                    {(['takeaway', 'dine_in'] as const).map((type) => (
                        <label
                            key={type}
                            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 text-sm font-medium has-checked:border-primary has-checked:bg-muted/40"
                        >
                            <input
                                type="radio"
                                className="size-4 accent-primary"
                                name="orderType"
                                checked={data.orderType === type}
                                onChange={() => setData('orderType', type)}
                            />
                            {type === 'takeaway' ? 'Takeaway' : 'Dine-in'}
                        </label>
                    ))}
                </fieldset>
            )}
            {tableNumber === null && data.orderType === 'dine_in' && (
                <div className="space-y-2">
                    <Label htmlFor="table" required>
                        Table number
                    </Label>
                    <Input
                        id="table"
                        required
                        type="number"
                        min={1}
                        max={999}
                        className="h-11 text-base md:text-sm"
                        value={data.tableNumber}
                        onChange={(e) => setData('tableNumber', e.target.value)}
                    />
                </div>
            )}
            <div className="space-y-2">
                <Label htmlFor="customer-name" required>
                    Your name
                </Label>
                <Input
                    id="customer-name"
                    required
                    autoComplete="name"
                    maxLength={100}
                    className="h-11 text-base md:text-sm"
                    value={data.customerName}
                    onChange={(e) => setData('customerName', e.target.value)}
                />
            </div>
            <div className="space-y-2">
                <Label htmlFor="note">Order note (optional)</Label>
                <Textarea
                    id="note"
                    maxLength={255}
                    placeholder="Less ice, no spice…"
                    className="min-h-20 text-base md:text-sm"
                    value={data.note}
                    onChange={(e) => setData('note', e.target.value)}
                />
            </div>
            {requireStorePin && (
                <div className="space-y-2">
                    <Label htmlFor="pin" required>
                        Today’s store PIN
                    </Label>
                    <Input
                        id="pin"
                        required
                        autoComplete="off"
                        inputMode="numeric"
                        pattern="[0-9]{4}"
                        maxLength={4}
                        aria-describedby="pin-help"
                        className="h-11 font-mono text-base tracking-widest"
                        value={data.storePin}
                        onChange={(e) =>
                            setData(
                                'storePin',
                                e.target.value.replace(/\D/g, ''),
                            )
                        }
                    />
                    <p id="pin-help" className="text-sm text-muted-foreground">
                        Ask staff for the four digits or check the board at the
                        counter.
                    </p>
                </div>
            )}
        </section>
    );
}
