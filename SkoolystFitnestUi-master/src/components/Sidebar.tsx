import {useEffect} from 'react'
import crmLogo from "../assets/skoolystfitnest.svg";
import crmIcon from "../assets/skoolystfitnest-icon.svg";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import {CSSObject, styled, Theme} from "@mui/material/styles";
import {AppBarProps as MuiAppBarProps} from "@mui/material/AppBar/AppBar";
import MuiDrawer from "@mui/material/Drawer";
import { NavLink } from 'react-router-dom';
import DonutLargeIcon from '@mui/icons-material/DonutLarge';
import Tooltip from '@mui/material/Tooltip';
import * as React from "react";
import {ROUTES,PERMISSIONS} from "../utils/constants";
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter';
import TransferWithinAStationIcon from '@mui/icons-material/TransferWithinAStation';
import SportsIcon from '@mui/icons-material/Sports';
import { hasPermission } from '../utils/permissions'
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import CategoryOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import SportsGymnasticsOutlinedIcon from '@mui/icons-material/SportsGymnasticsOutlined';
import ScheduleIcon from '@mui/icons-material/Schedule';
import PercentOutlinedIcon from '@mui/icons-material/PercentOutlined';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import InsightsIcon from '@mui/icons-material/Insights';
import ChecklistOutlinedIcon from '@mui/icons-material/ChecklistOutlined';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import {useTheme} from "@mui/material";
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import TrendingDownOutlinedIcon from '@mui/icons-material/TrendingDownOutlined';
import AltRouteIcon from "@mui/icons-material/AltRoute";

const openedMixin = (theme: Theme): CSSObject => ({
    width: drawerWidth,
    transition: theme.transitions.create('width', {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.enteringScreen,
    }),
    overflowX: 'hidden',
});

const closedMixin = (theme: Theme): CSSObject => ({
    transition: theme.transitions.create('width', {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    overflowX: 'hidden',
    width: `calc(${theme.spacing(7)} + 1px)`,
    [theme.breakpoints.up('sm')]: {
        width: `calc(${theme.spacing(8)} + 1px)`,
    },
});

const drawerWidth = 240
const DrawerHeader = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    padding: theme.spacing(0, 1),
    // necessary for content to be below app bar
    ...theme.mixins.toolbar,
}));

interface AppBarProps extends MuiAppBarProps {
    open?: boolean;
}

const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' })(
    ({ theme }) => ({
        width: drawerWidth,
        flexShrink: 0,
        whiteSpace: 'nowrap',
        boxSizing: 'border-box',
        variants: [
            {
                props: ({ open }) => open,
                style: {
                    ...openedMixin(theme),
                    '& .MuiDrawer-paper': openedMixin(theme),
                },
            },
            {
                props: ({ open }) => !open,
                style: {
                    ...closedMixin(theme),
                    '& .MuiDrawer-paper': closedMixin(theme),
                },
            },
        ],
    }),
);

function SideBar({open, drawerWidth}) {
    const theme = useTheme()
    const drawerPaperProps = {
        sx: {
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' }
        }
    }
    const iconStyles = {color: theme.palette.mode === 'dark' ? '#00f5ff' : '#444', fontSize: '1.2rem'}
    const labelTypography = {fontSize: '0.875rem'}
    const listBtnStyles = {height: 36, px: 2.5}

    useEffect(() => {

    },[open, drawerWidth])

    return (
        <Drawer variant="permanent" open={open} PaperProps={drawerPaperProps}>
            <DrawerHeader sx={{justifyContent: 'center'}}>
                <img src={open ? crmLogo : crmIcon} style={{ height: '25px', filter: theme.palette.mode === 'dark' ? 'invert(1)' : '' }}/>
            </DrawerHeader>
            <Divider/>
            <List>
                {/*<Typography variant="subtitle2" sx={{color:grey[500], pl:1.5, fontSize: '12px'}}>MAIN</Typography>*/}
                { hasPermission(PERMISSIONS.GYM.LIST) ?
                    <ListItem key="dashboard" disablePadding sx={{ display: 'block', }}>
                        <Tooltip title="Dashboard" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                            <ListItemButton component={NavLink} to={ROUTES.DASHBOARD} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                    <GridViewOutlinedIcon sx={iconStyles}/>
                                </ListItemIcon>
                                <ListItemText primary="Dashboard" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                            </ListItemButton>
                        </Tooltip>
                    </ListItem>
                    : <></>
                }
                { hasPermission(PERMISSIONS.BRAND.LIST) ?
                    <ListItem key="brand" disablePadding sx={{ display: 'block' }}>
                        <Tooltip title="Brands" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                            <ListItemButton component={NavLink} to={ROUTES.BRAND.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                    <WorkspacePremiumOutlinedIcon sx={iconStyles}/>
                                </ListItemIcon>
                                <ListItemText primary="Brands" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                            </ListItemButton>
                        </Tooltip>
                    </ListItem>
                    : <></>
                }
                { hasPermission(PERMISSIONS.GYM.LIST) ?
                    <ListItem key="gym" disablePadding sx={{ display: 'block' }}>
                        <Tooltip title="Gyms" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                            <ListItemButton component={NavLink} to={ROUTES.GYM.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                    <FitnessCenterIcon sx={iconStyles}/>
                                </ListItemIcon>
                                <ListItemText primary="Gyms" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                            </ListItemButton>
                        </Tooltip>
                    </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.LEAD.LIST) ?
                        <ListItem key="leads" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Leads" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.LEAD.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <TransferWithinAStationIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Leads" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.CUSTOMER.LIST) ?
                        <ListItem key="customers" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Customers" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.CUSTOMER.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <BadgeOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Customers" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                        : <></>
                }
                {
                    hasPermission(PERMISSIONS.INSTRUCTOR.LIST) ?
                        <ListItem key="instructors" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Instructors" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.INSTRUCTOR.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <SportsIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Instructors" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.SERVICE.LIST) ?
                        <ListItem key="services" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Services" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.SERVICE.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <SportsGymnasticsOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Services" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.CLASS_SCHEDULE.LIST) ?
                        <ListItem key="calendar" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Calendar" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.CALENDAR.VIEW} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <CalendarMonthIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Calendar" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                        : <></>
                }
                {
                    hasPermission(PERMISSIONS.MEMBERSHIP_PLAN_GROUP.LIST) ?
                        <ListItem key="membership-plan-group" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Plan Groups" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.MEMBERSHIP_PLAN_GROUP.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <CategoryOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Plan Groups" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.MEMBERSHIP_PLAN.LIST) ?
                        <ListItem key="membership-plan" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Membership Plans" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.MEMBERSHIP_PLAN.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <DonutLargeIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Membership Plans" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.PAYMENT_PLAN.LIST) ?
                        <ListItem key="payment-plan" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Payment Plans" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.PAYMENT_PLAN.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <SellOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Payment Plans" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.ADMIN.LIST) ?
                        <ListItem key="admins" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Admins" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.ADMIN.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <AdminPanelSettingsOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Admins" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.CLASS.LIST) ?
                        <ListItem key="classes" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Classes" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.CLASS.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <SchoolOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Classes" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.CLASS_SCHEDULE.LIST) ?
                        <ListItem key="class-schedules" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Class Schedules" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.CLASS_SCHEDULE.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <ScheduleIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Class Schedules" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.PAYMENT.LIST) ?
                        <ListItem key="sales" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Sales" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.REPORT.SALES} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <InsightsIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Sales" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.MEMBERSHIP.LIST) ?
                        <ListItem key="membership" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Memberships" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.MEMBERSHIP.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <CardMembershipIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Memberships" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                        : <></>
                }
                {
                    hasPermission(PERMISSIONS.EXPENSE.LIST) ?
                        <ListItem key="expense" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Expenses" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.EXPENSE.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <TrendingDownOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Expenses" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                        : <></>
                }
                {
                    hasPermission(PERMISSIONS.REPORT.PT_COMMISSION) ?
                        <ListItem key="pt-commission" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="PT Commission" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.REPORT.PT_COMMISSION} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <AltRouteIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="PT Commission" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                        : <></>
                }
                {
                    hasPermission(PERMISSIONS.GYM_QR_SESSION.LIST) ?
                        <ListItem key="attendance" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Attendance" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.GYM_QR_SESSION.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <ChecklistOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Attendance" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                        : <></>
                }
                {
                    hasPermission(PERMISSIONS.DISCOUNT.LIST) ?
                        <ListItem key="discounts" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Discounts" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.DISCOUNT.LIST} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <PercentOutlinedIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Discounts" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
                {
                    hasPermission(PERMISSIONS.SUBSCRIPTION.PAYMENT) ?
                        <ListItem key="subscription-payments" disablePadding sx={{ display: 'block' }}>
                            <Tooltip title="Subscription Payments" placement={'right'} disableHoverListener={open} disableFocusListener={open}>
                                <ListItemButton component={NavLink} to={ROUTES.SUBSCRIPTION.PAYMENT} sx={[listBtnStyles, open ? {justifyContent: 'initial' }: {justifyContent: 'center'}]}>
                                    <ListItemIcon sx={[{minWidth: 0, justifyContent: 'center',}, open ? {mr: 2} : {mr: 'auto'}]}>
                                        <AccountBalanceIcon sx={iconStyles}/>
                                    </ListItemIcon>
                                    <ListItemText primary="Subscription Payments" sx={[open ? {opacity: 1} : {opacity: 0}]} primaryTypographyProps={labelTypography}/>
                                </ListItemButton>
                            </Tooltip>
                        </ListItem>
                    : <></>
                }
            </List>
        </Drawer>
    )
}

export default SideBar
