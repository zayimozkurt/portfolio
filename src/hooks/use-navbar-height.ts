import { ADMIN_NAVBAR_HEIGHT } from '@/constants/navbar-height/admin-navbar-height.constant';
import { VISITOR_NAVBAR_HEIGHT } from '@/constants/navbar-height/visitor-navbar-height.constant';
import { useAppSelector } from '@/store/hooks';

/** Height of the fixed top navbar in px, which differs for the admin. */
export function useNavbarHeight(): number {
    const isAdmin = useAppSelector((state) => state.isAdmin);
    return isAdmin ? ADMIN_NAVBAR_HEIGHT : VISITOR_NAVBAR_HEIGHT;
}
