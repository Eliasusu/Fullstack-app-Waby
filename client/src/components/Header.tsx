import { useState, useEffect } from 'react'
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import Logo from './ui/logo.tsx'
import { useAuth } from '@/users/auth.context.tsx';
import { useNavigate } from 'react-router-dom';


export default function Header() {
  const [greeting, setGreeting] = useState('')
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const username = user?.username ?? ''

  const onClick = async () => {
    await logout();
    navigate('/login');
  }

  useEffect(() => {
    const updateGreeting = () => {
      const hour = new Date().getHours()
      if (hour >= 5 && hour < 12) setGreeting('Buenos días')
      else if (hour >= 12 && hour < 18) setGreeting('Buenas tardes')
      else setGreeting('Buenas noches')
    }

    updateGreeting()
    const interval = setInterval(updateGreeting, 60000)

    return () => clearInterval(interval)
  }, [])

  return (
    <header className="flex justify-between items-center bg-background p-4 text-white">
      <Logo dimensions='w-[30px]' />
      <div className="flex-grow text-center">
        <p className="text-white text-lg">
          <span className="font-light">{greeting}</span>, <span className="font-bold">{username}</span>
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger aria-label="Menú de usuario">
          <Avatar>
            {/* Solo la inicial: no se mandan datos del usuario a un servicio externo de avatares (#114). */}
            <AvatarFallback className="bg-gray-box2">{username.charAt(0)}</AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56 bg-grey-nav border-white/60">
          <DropdownMenuLabel>
            {username}
            {isAdmin && <span className="ml-2 rounded bg-red px-1.5 py-0.5 text-xs font-normal">Admin</span>}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className='font-light hover:bg-grey-box'
            onClick={() => navigate('/profile')}
          >Perfil</DropdownMenuItem>
          {/* Solo un admin ve el acceso a Administración (nota 76). */}
          {isAdmin && (
            <DropdownMenuItem
              className='font-light hover:bg-grey-box'
              onClick={() => navigate('/admin')}
            >Administración</DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem className='hover:bg-grey-box' onClick={onClick}>Cerrar sesión</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
