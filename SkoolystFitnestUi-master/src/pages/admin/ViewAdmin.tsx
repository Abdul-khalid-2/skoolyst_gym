import {useEffect, useState, useContext} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {ToastContext} from '../../hooks/ToastContext';
import {GENDERS, PERMISSIONS, ROUTES} from "../../utils/constants";
import PageTitle from "../../components/PageTitle";
import {GetAdmin} from "../../services/admin.service";
import {NavLink, useParams} from "react-router-dom";
import {
    Box,
    Chip,
    Typography,
    Card,
    CardContent,
    TableContainer,
    Table,
    TableBody,
    TableCell,
    TableRow
} from "@mui/material";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid2";
import * as React from "react";
import {first} from "lodash";
import Link from "@mui/material/Link";
import dayjs from "dayjs";
import Divider from "@mui/material/Divider";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import {hasPermission} from "../../utils/permissions";

function ViewAdmin() {
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const toastContext:any = useContext(ToastContext)
    const [loading, setLoading] = useState(false);
    const { id } = useParams();
    const [record, setRecord] = useState({});
    const btn = {
        to: ROUTES.ADMIN.EDIT(id),
        icon: <ModeEditIcon/>,
        show: hasPermission(PERMISSIONS.ADMIN.UPSERT),
    }

    useEffect(() => {
        setLoading(true)
        breadcrumbContext.setBreadcrumb([{to:ROUTES.ADMIN.LIST, name: 'Admins' }, {name: 'View Admin' }])
        GetAdmin(id).then((admin) => {
            setRecord(admin)
            setLoading(false)
        })
    }, []);

    return (
        <>
            <PageTitle title={record.fullName} backTo={ROUTES.ADMIN.LIST} btn={btn}/>
            <Grid container spacing={2}>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <>
                            <Card>
                                <CardContent>
                                    <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Admin details</Typography>
                                    <Divider/>
                                    <TableContainer>
                                        <Table>
                                            <TableBody>
                                                <TableRow>
                                                    <TableCell sx={{fontWeight: 'bold'}}>Name:</TableCell>
                                                    <TableCell>{record.fullName}</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell sx={{fontWeight: 'bold'}}>Gender:</TableCell>
                                                    <TableCell>{GENDERS[record.gender]}</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell sx={{fontWeight: 'bold'}}>Phone:</TableCell>
                                                    <TableCell>{record.phone}</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell sx={{fontWeight: 'bold'}}>Email:</TableCell>
                                                    <TableCell>{record.email}</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell sx={{fontWeight: 'bold'}}>Role:</TableCell>
                                                    <TableCell>{first(record.roles)?.name}</TableCell>
                                                </TableRow>
                                                {
                                                    record.gymId ?
                                                        <TableRow>
                                                            <TableCell sx={{fontWeight: 'bold'}}>Gym:</TableCell>
                                                            <TableCell><Link component={NavLink} to={ROUTES.GYM.VIEW(first(record.gyms).id)} underline={'none'}>{first(record.gyms).name}</Link></TableCell>
                                                        </TableRow>
                                                        : <></>
                                                }
                                                {
                                                    record.brandId ?
                                                        <TableRow>
                                                            <TableCell sx={{fontWeight: 'bold'}}>Brand:</TableCell>
                                                            <TableCell><Link component={NavLink} to={ROUTES.BRAND.VIEW(first(record.brands).id)} underline={'none'}>{first(record.brands).name}</Link></TableCell>
                                                        </TableRow>
                                                        : <></>
                                                }
                                                <TableRow>
                                                    <TableCell sx={{fontWeight: 'bold'}}>Status:</TableCell>
                                                    <TableCell><Chip label={record.status} color={record.status ? 'success' : ''}/></TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell sx={{ fontWeight: 'bold' }}>Created:</TableCell>
                                                    <TableCell>{ dayjs(record.createdAt).format("MMM DD, YYYY") + ' By ' + record.createdBy?.fullName }</TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell sx={{ fontWeight: 'bold' }}>Updated:</TableCell>
                                                    <TableCell>{ record.lastUpdatedBy ? dayjs(record.updatedAt).format("MMM DD, YYYY") + ' By ' + record.lastUpdatedBy?.fullName : '-' }</TableCell>
                                                </TableRow>
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        </>
                    }
                </Grid>
            </Grid>
        </>
    )
}

export default ViewAdmin
