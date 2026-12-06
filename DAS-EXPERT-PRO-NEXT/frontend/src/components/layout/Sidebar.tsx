import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  BarChart3,
  Calendar,
  Settings,
  Server,
  Menu,
  X,
  Users,
  Book,
  Trophy,
} from 'lucide-react';
import { useSidebar } from './SidebarContext';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Trades', href: '/trades', icon: ShoppingBag },
  { name: 'Accounts', href: '/accounts', icon: Users },
  { name: 'Stats', href: '/stats', icon: BarChart3 },
  { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'Notebook', href: '/notebook', icon: Book },
  { name: 'Plays', href: '/plays', icon: Book },
  { name: 'Prop Firms', href: '/prop-firms', icon: Trophy },
  { name: 'Calendar', href: '/calendar', icon: Calendar },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar() {
  const { collapsed, toggleCollapsed } = useSidebar();

  return (
    <>
      {/* Mobile sidebar toggle */}
      <button
        onClick={toggleCollapsed}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-white dark:bg-gray-800 shadow-lg hover:bg-gray-100 dark:hover:bg-gray-700 lg:hidden"
        aria-label="Toggle sidebar"
      >
        {collapsed ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Desktop sidebar */}
      <aside
        className={`
          hidden lg:block w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800
          transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'}
        `}
      >
        <nav className="p-4">
          <div className="mb-6">
            <h1 className={`text-xl font-bold text-gray-900 dark:text-white ${collapsed ? 'text-sm' : 'text-lg'}`}>
              {!collapsed && 'DAS Expert Pro'}
            </h1>
          </div>

          <ul className="space-y-1">
            {navigation.map((item) => (
              <li key={item.name}>
                <NavLink
                  to={item.href}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                     ${isActive
                      ? 'bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`
                  }
                >
                  <item.icon size={20} />
                  <span className={collapsed ? 'hidden' : 'block'}>{item.name}</span>
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Status indicator */}
          <div className="mt-6">
            <button
              onClick={() => (collapsed ? toggleCollapsed() : toggleCollapsed())}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              <Server size={20} />
              <span className={collapsed ? 'hidden' : 'block'}>Collapse</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Mobile sidebar overlay */}
      {!collapsed && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/50"
          onClick={toggleCollapsed}
        />
      )}
    </>
  );
}