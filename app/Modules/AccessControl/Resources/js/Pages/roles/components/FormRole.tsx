import { useForm } from '@inertiajs/react';
import { EditIcon, Loader2, Plus } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Role } from '@/types';
import { PermissionMatrix } from '../../../Components/PermissionMatrix';

interface FormRoleProps {
    role?: Role;
    all_permissions: string[];
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    hideTrigger?: boolean;
}

function FormRoleBody({
    role,
    allPermissions,
    onClose,
}: {
    role?: Role;
    allPermissions: string[];
    onClose: () => void;
}) {
    const isEdit = Boolean(role);
    const isSuperAdmin = role?.role_name === 'super_admin';

    const { data, setData, post, put, processing, errors } = useForm<{
        role_name: string;
        permissions: string[];
    }>({
        role_name: role?.role_name ?? '',
        permissions: role?.permissions ?? [],
    });

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onClose(),
        };

        if (isEdit && role) {
            put(`/roles/${role.id}`, options);
        } else {
            post('/roles', options);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="mb-0 shrink-0 border-b border-border px-6 py-4 text-left">
                <DialogTitle>
                    {isEdit ? 'Edit Role' : 'Create Role'}
                </DialogTitle>
                <DialogDescription>
                    Define the role name and baseline permissions inherited by
                    all users assigned to this role.
                </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
                <div className="space-y-1.5">
                    <Label htmlFor="role_name" required>
                        Role Name
                    </Label>
                    <Input
                        id="role_name"
                        value={data.role_name}
                        disabled={isSuperAdmin}
                        onChange={(event) =>
                            setData('role_name', event.target.value)
                        }
                        placeholder="e.g. manager, barista, supervisor"
                        className="h-10 text-base md:text-sm"
                        required
                    />
                    <InputError message={errors.role_name} />
                </div>

                <div className="space-y-2">
                    <Label>Baseline Permissions</Label>
                    <PermissionMatrix
                        allPermissions={allPermissions}
                        selected={data.permissions}
                        onChange={(next) => setData('permissions', next)}
                        disabled={isSuperAdmin}
                        idPrefix={`role-${role?.id ?? 'new'}`}
                    />
                    <InputError message={errors.permissions} />
                </div>
            </div>

            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-muted/30 px-6 py-4">
                <Button
                    variant="outline"
                    type="button"
                    onClick={onClose}
                    className="min-h-10"
                >
                    Cancel
                </Button>
                <Button
                    disabled={processing || isSuperAdmin}
                    type="submit"
                    className="min-h-10 gap-2"
                >
                    {processing && (
                        <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                        />
                    )}
                    {isEdit ? 'Save Changes' : 'Create Role'}
                </Button>
            </DialogFooter>
        </form>
    );
}

const FormRole = ({
    role,
    all_permissions,
    open: controlledOpen,
    onOpenChange,
    hideTrigger = false,
}: FormRoleProps) => {
    const isEdit = Boolean(role);
    const [internalOpen, setInternalOpen] = useState(false);
    const open = controlledOpen ?? internalOpen;
    const setOpen = onOpenChange ?? setInternalOpen;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {!hideTrigger && (
                <DialogTrigger asChild>
                    <Button
                        type="button"
                        variant={isEdit ? 'ghost' : 'default'}
                        size={isEdit ? 'icon' : 'default'}
                        aria-label={
                            isEdit ? `Edit role ${role?.role_name}` : undefined
                        }
                        className={
                            isEdit
                                ? 'h-10 w-10 hover:text-primary sm:h-8 sm:w-8'
                                : 'min-h-10'
                        }
                    >
                        {isEdit ? (
                            <EditIcon className="h-4 w-4" aria-hidden="true" />
                        ) : (
                            <>
                                <Plus
                                    className="mr-2 h-4 w-4"
                                    aria-hidden="true"
                                />
                                Add Role
                            </>
                        )}
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
                {open && (
                    <FormRoleBody
                        key={role?.id ?? 'new'}
                        role={role}
                        allPermissions={all_permissions}
                        onClose={() => setOpen(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default FormRole;
