import {useContext, useEffect, useState} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {CHAMPION_TYPE, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import {NavLink, useParams} from 'react-router-dom';
import {GetMembershipPlan} from "../../services/membership.plan.service";
import PageTitle from "../../components/PageTitle";
import Grid from "@mui/material/Grid2";
import {
    Box,
    Card,
    CardContent,
    Chip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableRow,
    Typography
} from "@mui/material";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import * as React from "react";
import Link from "@mui/material/Link";
import {startCase,toLower} from "lodash";
import dayjs from "dayjs";
import {AdminContext} from "../../hooks/AdminContext";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import {hasPermission} from "../../utils/permissions";

function ViewMembershipPlan() {
    const adminContext = useContext(AdminContext)
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const [loading, setLoading] = useState(true);
    const { id } = useParams();
    const [record, setRecord] = useState({});
    const btn = {
        to: ROUTES.MEMBERSHIP_PLAN.EDIT(id),
        icon: <ModeEditIcon/>,
        show: hasPermission(PERMISSIONS.MEMBERSHIP_PLAN.UPSERT),
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{to:ROUTES.MEMBERSHIP_PLAN.LIST, name: 'Membership Plans' }, {name: 'View Membership Plan' }])
        GetMembershipPlan(id).then((record) => {
            setRecord(record)
            setLoading(false)
        })
    }, []);

    return (
        <>
            <PageTitle title={record.name} backTo={ROUTES.MEMBERSHIP_PLAN.LIST} btn={btn}/>
            <Grid container spacing={2}>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Membership Plan Details</Typography>
                                <Divider/>
                                <TableContainer>
                                    <Table>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Name:</TableCell>
                                                <TableCell>{record.name}</TableCell>
                                            </TableRow>
                                            {
                                                ROLE.SUPER_ADMIN === adminContext.admin.role.name.toLowerCase() ?
                                                    <TableRow>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Brand:</TableCell>
                                                        <TableCell>
                                                            <Link component={NavLink} to={ROUTES.BRAND.VIEW(record.group.brand.id)} underline={'none'}>{record.group.brand.name}</Link>
                                                        </TableCell>
                                                    </TableRow>
                                                    :<></>
                                            }
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Plan Group:</TableCell>
                                                <TableCell>
                                                    <Link component={NavLink} to={ROUTES.MEMBERSHIP_PLAN_GROUP.VIEW(record.group.id)} underline={'none'}>{record.group.name}</Link>
                                                </TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Cancellation Period:</TableCell>
                                                <TableCell>{record.gracePeriodCancellation} day(s)</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Description:</TableCell>
                                                <TableCell>{record.description || '-'}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Created:</TableCell>
                                                <TableCell>{ dayjs(record.createdAt).format("MMM DD, YYYY") + ' By ' + record.createdBy.fullName }</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Updated:</TableCell>
                                                <TableCell>{ record.lastUpdatedBy ? dayjs(record.updatedAt).format("MMM DD, YYYY") + ' By ' + record.lastUpdatedBy.fullName : '-' }</TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </CardContent>
                        </Card>
                    }
                </Grid>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5}} color={'primary'}>Plan options</Typography>
                                <Divider/>
                                <TableContainer>
                                    <Table>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Booking Status:</TableCell>
                                                <TableCell><Chip label={record.visible ? 'Enabled' : 'Disabled'} color={ record.visible ? 'success' : '' } /></TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Scope:</TableCell>
                                                <TableCell>{record.isChampion ? 'Global' : 'Local'}</TableCell>
                                            </TableRow>
                                            {
                                                record.isChampion ?
                                                    <TableRow>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Scope:</TableCell>
                                                        <TableCell>{startCase(toLower(record.championType))}</TableCell>
                                                    </TableRow>
                                                    :<></>
                                            }
                                            {
                                                record.isChampion && record.championType === CHAMPION_TYPE.CUSTOM ?
                                                    <TableRow>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Scope:</TableCell>
                                                        <TableCell>{record.customGyms.map((e) => {
                                                            return (<Link component={NavLink} to={ROUTES.GYM.VIEW(e.id)} underline={'none'}><Chip label={e.name} sx={{mr:0.5}}/></Link>)
                                                        })}</TableCell>
                                                    </TableRow>
                                                    :<></>
                                            }
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </CardContent>
                        </Card>
                    }
                </Grid>
            </Grid>
        </>
    )
}

export default ViewMembershipPlan
