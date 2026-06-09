import {useContext, useEffect, useState} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {DISCOUNT_ON, DISCOUNT_TYPE, GLOBAL_STATUSES, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import {NavLink, useParams} from 'react-router-dom';
import {GetDiscount} from "../../services/discount.service";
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
import Link from "@mui/material/Link";
import * as React from "react";
import {AdminContext} from "../../hooks/AdminContext";
import {startCase,toLower} from "lodash";
import dayjs from "dayjs";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import {hasPermission} from "../../utils/permissions";

function ViewDiscount() {
    const adminContext = useContext(AdminContext)
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const [loading, setLoading] = useState(true);
    const { id } = useParams();
    const [record, setRecord] = useState({});
    const btn = {
        to: ROUTES.DISCOUNT.EDIT(id),
        icon: <ModeEditIcon/>,
        show: hasPermission(PERMISSIONS.DISCOUNT.UPSERT),
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{to:ROUTES.DISCOUNT.LIST, name: 'Discounts' }, {name: 'View Discount' }])
        GetDiscount(id).then((discount) => {
            setRecord(discount)
            setLoading(false)
        })
    }, []);

    return (
        <>
            <PageTitle title={record.name} backTo={ROUTES.DISCOUNT.LIST} btn={btn}/>
            <Grid container spacing={2}>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Discount Details</Typography>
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
                                                            <Link component={NavLink} to={ROUTES.BRAND.VIEW(record.brand.id)} underline={'none'}>{record.brand.name}</Link>
                                                        </TableCell>
                                                    </TableRow>
                                                    : <></>
                                            }
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Discount on:</TableCell>
                                                <TableCell>{DISCOUNT_ON[record.discountOn]}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Start Date:</TableCell>
                                                <TableCell>{dayjs(record.startDate).format("MMM DD, YYYY")}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>End Date:</TableCell>
                                                <TableCell>{dayjs(record.endDate).format("MMM DD, YYYY")}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Status:</TableCell>
                                                <TableCell><Chip label={record.status} color={ record.status === GLOBAL_STATUSES.ACTIVE ? 'success' : '' } /></TableCell>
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
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Discount Options</Typography>
                                <Divider/>
                                <TableContainer>
                                    <Table>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold', width: '300px'}}>Target Members:</TableCell>
                                                <TableCell>{record.forMembers ? 'Yes' : 'No'}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Target Non Members:</TableCell>
                                                <TableCell>{record.forNonMembers ? 'Yes' : 'No'}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Discount type:</TableCell>
                                                <TableCell>{startCase(toLower(DISCOUNT_TYPE[record.discountType]))}</TableCell>
                                            </TableRow>
                                            {
                                                record.discountType === DISCOUNT_TYPE.PERCENTAGE ?
                                                    <>
                                                        <TableRow>
                                                            <TableCell sx={{fontWeight: 'bold'}}>Discount (%):</TableCell>
                                                            <TableCell>{record.percentage}%</TableCell>
                                                        </TableRow>
                                                        <TableRow>
                                                            <TableCell sx={{fontWeight: 'bold'}}>Discount Cap:</TableCell>
                                                            <TableCell>{record.brand.country.currency.symbol+record.maxLimit}</TableCell>
                                                        </TableRow>
                                                    </>
                                                    :<></>
                                            }
                                            {
                                                record.discountType === DISCOUNT_TYPE.FIXED ?
                                                    <TableRow>
                                                        <TableCell sx={{fontWeight: 'bold'}}>Discount Amount:</TableCell>
                                                        <TableCell>{record.brand.country.currency.symbol+record.fixedAmount}</TableCell>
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

export default ViewDiscount