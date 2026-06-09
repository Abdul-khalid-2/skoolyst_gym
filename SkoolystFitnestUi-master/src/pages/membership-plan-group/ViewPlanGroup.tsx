import {useContext, useEffect, useState} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import {NavLink, useParams} from 'react-router-dom';
import {GetMembershipPlanGroup} from "../../services/membership.plan.group.service";
import PageTitle from "../../components/PageTitle";
import Grid from "@mui/material/Grid2";
import {Box, Card, CardContent, Table, TableBody, TableCell, TableContainer, TableRow} from "@mui/material";
import CircularProgress from "@mui/material/CircularProgress";
import * as React from "react";
import Link from "@mui/material/Link";
import dayjs from "dayjs";
import {AdminContext} from "../../hooks/AdminContext";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import {hasPermission} from "../../utils/permissions";

function ViewPlanGroup() {
    const adminContext = useContext(AdminContext)
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const [loading, setLoading] = useState(true);
    const { id } = useParams();
    const [record, setRecord] = useState({});
    const btn = {
        to: ROUTES.MEMBERSHIP_PLAN_GROUP.EDIT(id),
        icon: <ModeEditIcon/>,
        show: hasPermission(PERMISSIONS.MEMBERSHIP_PLAN_GROUP.UPSERT),
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{to:ROUTES.MEMBERSHIP_PLAN_GROUP.LIST, name: 'Plan Groups' }, {name: 'View Plan Group' }])
        GetMembershipPlanGroup(id).then((planGroup) => {
            setRecord(planGroup)
            setLoading(false)
        })
    }, []);

    return (
        <>
            <PageTitle title={record.name} backTo={ROUTES.MEMBERSHIP_PLAN_GROUP.LIST} btn={btn}/>
            <Grid container spacing={2}>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <Card>
                            <CardContent>
                                <TableContainer>
                                    <Table>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Name:</TableCell>
                                                <TableCell>{record.name}</TableCell>
                                            </TableRow>
                                            {
                                                ROLE.SUPER_ADMIN === adminContext.admin.role.name.toLowerCase() ?
                                                    <TableRow>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Brand:</TableCell>
                                                        <TableCell>
                                                            <Link component={NavLink} to={ROUTES.BRAND.VIEW(record.brand.id)} underline={'none'}>{record.brand.name}</Link>
                                                        </TableCell>
                                                    </TableRow>
                                                    :<></>
                                            }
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
            </Grid>
        </>
    )
}

export default ViewPlanGroup
