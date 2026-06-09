import {useNavigate} from "react-router";
import {Logout, EmptyLocalStorage} from '../services/auth/auth.service'
import {AdminContext} from '../hooks/AdminContext';
import MuiAppBar from '@mui/material/AppBar';
import {Paper, Divider, Toolbar, IconButton, ListItemIcon, Typography, Box, Menu, Tooltip, Avatar, MenuItem, Button, useTheme} from '@mui/material';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import { NavLink } from 'react-router-dom';
import {useContext, useEffect, useState} from "react";
import MenuIcon from "@mui/icons-material/Menu";
import PowerSettingsNewOutlinedIcon from '@mui/icons-material/PowerSettingsNewOutlined';
import {styled} from "@mui/material/styles";
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import {PERMISSIONS, ROLE, ROUTES} from "../utils/constants";
import {hasPermission} from "../utils/permissions";
import PlayCircleOutlinedIcon from "@mui/icons-material/PlayCircleOutlined";

const drawerWidth = 240

const AppBar = styled(MuiAppBar, {
    shouldForwardProp: (prop) => prop !== 'open',
})<AppBarProps>(({ theme }) => ({
    zIndex: theme.zIndex.drawer + 1,
    transition: theme.transitions.create(['width', 'margin'], {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    variants: [
        {
            props: ({ open }) => open,
            style: {
                marginLeft: drawerWidth,
                width: `calc(100% - ${drawerWidth}px)`,
                transition: theme.transitions.create(['width', 'margin'], {
                    easing: theme.transitions.easing.sharp,
                    duration: theme.transitions.duration.enteringScreen,
                }),
            },
        },
    ],
}));


function Header({open, drawerWidth, handleDrawerOpen, isDarkMode, handleThemeChange}) {
    const adminContext = useContext(AdminContext)
    const navigate = useNavigate()
    const menus = [
        {name: 'Sales', route: ROUTES.REPORT.SALES, permission: PERMISSIONS.PAYMENT.LIST},
        {name: 'Expense', route: ROUTES.EXPENSE.LIST, permission: PERMISSIONS.EXPENSE.LIST},
        {name: 'Memberships', route: ROUTES.MEMBERSHIP.LIST, permission: PERMISSIONS.MEMBERSHIP.LIST},
        {name: 'Attendance', route: ROUTES.GYM_QR_SESSION.LIST, permission: PERMISSIONS.GYM_QR_SESSION.LIST},
        {name: 'Calendar', route: ROUTES.CALENDAR.VIEW, permission: PERMISSIONS.CLASS_SCHEDULE.LIST},
    ];

    // ROUTES.CALENDAR.VIEW
    const [anchorElNav, setAnchorElNav] = useState<null | HTMLElement>(null);
    const [anchorElUser, setAnchorElUser] = useState<null | HTMLElement>(null);

    const [toast, setToast] = useState(false);
    const [toastSeverity, setToastSeverity] = useState('info');
    const [toastMessage, setToastMessage] = useState('');

    const handleCloseNavMenu = () => {
        setAnchorElNav(null);
    };

    const handleCloseUserMenu = () => {
        setAnchorElUser(null);
    };

    const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorElUser(event.currentTarget);
    };

    async function handleLogout() {
        await Logout().then(async (data) => {
            if (data.status) {
                await EmptyLocalStorage();
                navigate('/')
            } else {
                setToastSeverity('error')
                setToastMessage(data.message)
                setToast(true)
            }
            setAnchorElNav(null);
        }).catch((error) => {
            setAnchorElNav(null);
            setToastSeverity('error')
            setToastMessage(error.response.data.message)
            setToast(true)
        })
    }

    useEffect(() => {

    },[open, drawerWidth, isDarkMode])

    return (
        <AppBar position="fixed" open={open} elevation={0} variant={'outlined'} sx={{ width: `calc(100% - ${ open ? drawerWidth : 65}px)`, ml: `${ open ? drawerWidth : 65}px`}}>
            <Toolbar>
                <IconButton
                    aria-label="open drawer"
                    onClick={handleDrawerOpen}
                    edge="start">
                    { open ? <MenuIcon /> : <MenuOpenIcon /> }
                </IconButton>
                <Box sx={{ flexGrow: 1, justifyContent:'center', display: { xs: 'none', md: 'flex' } }}>
                    {menus.map((menu) => (
                        <Button key={menu.name} size="small" sx={{ mx: 0.5, display: menu.permission ? (hasPermission(menu.permission) ? 'inline-flex' : 'none') : 'inline-flex' }} component={NavLink} to={menu.route}>{menu.name}</Button>
                    ))}
                    {
                        hasPermission(PERMISSIONS.LEAD.UPSERT) ?
                            <Button variant="contained" size="small" sx={{ ml: 1 }} component={NavLink} to={ROUTES.LEAD.CREATE}>Create</Button>
                            :<></>
                    }
                </Box>
                <Box sx={{ flexGrow: 0, ml: 'auto' }}>
                    <Tooltip title="Visibility">
                        <IconButton onClick={handleThemeChange} aria-label="change-mode">
                            { isDarkMode ? <LightModeOutlinedIcon color={'warning'} /> : <DarkModeIcon color={'primary'} /> }
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Your profile and settings">
                        <IconButton onClick={handleOpenUserMenu}>
                            <Avatar sx={{ bgcolor: isDarkMode ? 'grey' : 'black', width: 35, height: 35, fontSize: 15 }}>{adminContext.admin.firstName.charAt(0)}</Avatar>
                        </IconButton>
                    </Tooltip>
                    <Menu
                        sx={{ mt: '45px'}}
                        id="menu-appbar"
                        anchorEl={anchorElUser}
                        anchorOrigin={{
                            vertical: 'top',
                            horizontal: 'right',
                        }}
                        keepMounted
                        transformOrigin={{
                            vertical: 'top',
                            horizontal: 'right',
                        }}
                        open={Boolean(anchorElUser)}
                        onClose={handleCloseUserMenu}>
                        <Paper sx={{ minWidth: '230px'}} elevation={0}>
                            <Box sx={{ py: 1, px:2 }}>
                                <Typography variant="subtitle2" gutterBottom>Account</Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                    <Avatar sx={{ bgcolor: isDarkMode ? 'grey' : 'black', width: 45, height: 45, fontSize: 20 }}>{adminContext.admin.firstName.charAt(0)}</Avatar>
                                    <Box sx={{ ml: 1, textAlign: 'left', pr:1 }}>
                                        <Typography variant="body1">{adminContext.admin.firstName}</Typography>
                                        <Typography variant="body2" textTransform="capitalize">{adminContext.admin.role.name}</Typography>
                                    </Box>
                                </Box>
                            </Box>
                            <Divider sx={{mb:1}}/>
                            <Typography sx={{ px:2 }} variant="subtitle2" gutterBottom>Manage account</Typography>
                            {/*<MenuItem key="profile" component={NavLink} to={'/dashboard'} onClick={handleCloseUserMenu}>*/}
                            {/*    <ListItemIcon>*/}
                            {/*        <AccountCircleOutlinedIcon fontSize="small" />*/}
                            {/*    </ListItemIcon>*/}
                            {/*    <Typography sx={{ textAlign: 'center' }}>Profile</Typography>*/}
                            {/*</MenuItem>*/}
                            {
                                [ROLE.BRAND_ADMIN].includes(adminContext.admin.role.name.toLowerCase()) ?
                                    <MenuItem key="subscription-view" component={NavLink} to={ROUTES.SUBSCRIPTION.VIEW} onClick={handleCloseUserMenu}>
                                        <ListItemIcon>
                                            <PlayCircleOutlinedIcon fontSize="small"/>
                                        </ListItemIcon>
                                        <Typography sx={{ textAlign: 'center' }}>Subscription</Typography>
                                    </MenuItem>
                                    :<></>
                            }
                            <MenuItem key="logout" component={NavLink} onClick={handleLogout}>
                                <ListItemIcon>
                                    <PowerSettingsNewOutlinedIcon fontSize="small" />
                                </ListItemIcon>
                                <Typography sx={{ textAlign: 'center' }}>Logout</Typography>
                            </MenuItem>
                        </Paper>
                    </Menu>
                </Box>
            </Toolbar>

        </AppBar>
    )
}

export default Header
