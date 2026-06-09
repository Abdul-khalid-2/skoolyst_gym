import {useContext, useEffect, useState} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {CLASS_TYPE, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import {NavLink, useParams} from 'react-router-dom';
import {GetGymClass} from "../../services/class.service";
import PageTitle from "../../components/PageTitle";
import Grid from "@mui/material/Grid2";
import {Box, Card, CardContent, Table, TableBody, TableCell, TableContainer, TableRow, Typography, Button} from "@mui/material";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Link from "@mui/material/Link";
import * as React from "react";
import {AdminContext} from "../../hooks/AdminContext";
import LaunchIcon from '@mui/icons-material/Launch';
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import {hasPermission} from "../../utils/permissions";

function ViewGymClass() {
    const adminContext = useContext(AdminContext)
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const [loading, setLoading] = useState(true);
    const { id } = useParams();
    const [record, setRecord] = useState({});
    const btn = {
        to: ROUTES.CLASS.EDIT(id),
        icon: <ModeEditIcon/>,
        show: hasPermission(PERMISSIONS.CLASS.UPSERT),
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{to:ROUTES.CLASS.LIST, name: 'Classes' }, {name: 'View Class' }])
        GetGymClass(id).then((service) => {
            setRecord(service)
            setLoading(false)
        })
    }, []);

    return (
        <>
            <PageTitle title={record.name} backTo={ROUTES.CLASS.LIST} btn={btn}/>
            <Grid container spacing={2}>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Class details</Typography>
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
                                                <TableCell sx={{fontWeight: 'bold'}}>Category:</TableCell>
                                                <TableCell>{record.gymClassCategory.name}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Class type:</TableCell>
                                                <TableCell>{CLASS_TYPE[record.classType]}</TableCell>
                                            </TableRow>
                                            {
                                                CLASS_TYPE[record.classType] === CLASS_TYPE.ONLINE ?
                                                    <TableRow>
                                                        <TableCell sx={{ fontWeight: 'bold' }}>Web URL:</TableCell>
                                                        <TableCell>
                                                            <Button href={record.onlineLink} target="_blank" rel="noreferrer" variant={'contained'} size="small" endIcon={<LaunchIcon />}>LINK</Button>
                                                        </TableCell>
                                                    </TableRow>: <></>
                                            }
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Description:</TableCell>
                                                <TableCell>{record.description || '-'}</TableCell>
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

export default ViewGymClass
