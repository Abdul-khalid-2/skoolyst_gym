import {useContext, useEffect, useState} from 'react'
import {PAYMENT_TYPE, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import {NavLink, useParams} from 'react-router-dom';
import {GetPaymentPlan} from "../../services/payment.plan.service";
import PageTitle from "../../components/PageTitle";
import {BreadcrumbContext} from "../../hooks/BreadcrumbContext";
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
import Link from "@mui/material/Link";
import * as React from "react";
import Grid from "@mui/material/Grid2";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import {AdminContext} from "../../hooks/AdminContext";
import dayjs from "dayjs";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import {hasPermission} from "../../utils/permissions";
import {capitalize} from "lodash";

function ViewPaymentPlan() {
    const adminContext = useContext(AdminContext)
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const [loading, setLoading] = useState(true);
    const { id } = useParams();
    const [record, setRecord] = useState({});
    const btn = {
        to: ROUTES.PAYMENT_PLAN.EDIT(id),
        icon: <ModeEditIcon/>,
        show: hasPermission(PERMISSIONS.PAYMENT_PLAN.UPSERT),
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{to:ROUTES.PAYMENT_PLAN.LIST, name: 'Payment Plan' }, {name: 'View Payment Plan' }])
        GetPaymentPlan(id).then((paymentPlan) => {
            setRecord(paymentPlan)
            setLoading(false)
        })
    }, []);

    return (
        <>
            <PageTitle title={record.name} backTo={ROUTES.PAYMENT_PLAN.LIST} btn={btn}/>
            <Grid container spacing={2}>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Payment Plan Details</Typography>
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
                                                        <TableCell sx={{fontWeight: 'bold'}}>Brand:</TableCell>
                                                        <TableCell>
                                                            <Link component={NavLink} to={ROUTES.BRAND.VIEW(record.membershipPlan.group.brand.id)} underline={'none'}>{record.membershipPlan.group.brand.name}</Link>
                                                        </TableCell>
                                                    </TableRow>
                                                    :<></>
                                            }
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Price:</TableCell>
                                                <TableCell>{record?.membershipPlan?.group?.brand?.country?.currency?.symbol+record.price}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Joining Fee:</TableCell>
                                                <TableCell>{record?.membershipPlan?.group?.brand?.country?.currency?.symbol+record.joiningFee}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Time Period:</TableCell>
                                                <TableCell>{record.recursionDuration+' '+capitalize(record.recursionPeriod+'(s)')}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Membership Plan:</TableCell>
                                                <TableCell>
                                                    <Link component={NavLink} to={ROUTES.MEMBERSHIP_PLAN.VIEW(record.membershipPlan.id)} underline={'none'}>{record.membershipPlan.name}</Link>
                                                </TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Service Pack:</TableCell>
                                                <TableCell>{
                                                    record.servicePacks.length> 0 ?
                                                        <>
                                                            {
                                                                record.servicePacks.map(({service}) => {
                                                                    return (<Link component={NavLink} to={ROUTES.SERVICE.VIEW(service.id)} underline={'none'}><Chip label={service.name} sx={{mr:0.5}}/></Link>)
                                                                })
                                                            }
                                                        </>
                                                    : <>-</>
                                                }</TableCell>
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
                {/*<Grid size={6}>*/}
                {/*    {loading ?*/}
                {/*        <Box sx={{textAlign: 'center'}}>*/}
                {/*            <CircularProgress/>*/}
                {/*        </Box>*/}
                {/*        :*/}
                {/*        <Card>*/}
                {/*            <CardContent>*/}
                {/*                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Plan options</Typography>*/}
                {/*                <TableContainer>*/}
                {/*                    <Table>*/}
                {/*                        <TableBody>*/}
                {/*                            <TableRow>*/}
                {/*                                <TableCell sx={{ fontWeight: 'bold' }}>Allow freeze:</TableCell>*/}
                {/*                                <TableCell><Chip label={record.allowFreeze ? 'Allowed' : 'Not allowed'} color={ record.allowFreeze ? 'success' : '' } /></TableCell>*/}
                {/*                            </TableRow>*/}
                {/*                            <TableRow>*/}
                {/*                                <TableCell sx={{ fontWeight: 'bold' }}>Finite:</TableCell>*/}
                {/*                                <TableCell><Chip label={record.hasEndDate ? 'Yes' : 'No'} color={ record.hasEndDate ? 'success' : '' } /></TableCell>*/}
                {/*                            </TableRow>*/}
                {/*                            <TableRow>*/}
                {/*                                <TableCell sx={{ fontWeight: 'bold' }}>Billing Method:</TableCell>*/}
                {/*                                <TableCell>{record.type === PAYMENT_TYPE.SINGLE ? 'Prepaid' : 'Subscription'}</TableCell>*/}
                {/*                            </TableRow>*/}
                {/*                            {*/}
                {/*                                record.type === PAYMENT_TYPE.RECURRING ?*/}
                {/*                                    <TableRow>*/}
                {/*                                        <TableCell sx={{ fontWeight: 'bold' }}>Charge on 1<Typography component="sup" sx={{ fontSize: '0.75em' }}>st</Typography>:</TableCell>*/}
                {/*                                        <TableCell><Chip label={record.chargeOnFirst ? 'Enabled' : 'Disabled'} color={ record.chargeOnFirst ? 'success' : '' } /></TableCell>*/}
                {/*                                    </TableRow>*/}
                {/*                                    : <></>*/}
                {/*                            }*/}
                {/*                        </TableBody>*/}
                {/*                    </Table>*/}
                {/*                </TableContainer>*/}
                {/*            </CardContent>*/}
                {/*        </Card>*/}
                {/*    }*/}
                {/*</Grid>*/}
            </Grid>
        </>
    )
}

export default ViewPaymentPlan
