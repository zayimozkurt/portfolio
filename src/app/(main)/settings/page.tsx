import { ChangePasswordForm } from '@/components/settings/ChangePasswordForm';
import { UserService } from '@/services/user.service';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

// Admin-only. Checked on the server so the page never renders for a visitor;
// the API it calls is guarded separately by the proxy.
export default async function Page() {
    const authorizationResponse = await UserService.authorize((await cookies()).get('jwt')?.value);
    if (!authorizationResponse.isSuccess) redirect('/admin');

    return (
        <div className="w-full flex flex-col items-center px-2 sm:px-6 py-8 sm:py-12">
            <div className="w-full max-w-[460px] flex flex-col gap-8">
                <h1 className="font-semibold text-2xl">Settings</h1>
                <ChangePasswordForm />
            </div>
        </div>
    );
}
