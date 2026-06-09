import {useEffect, useState, useContext} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {DAY_TO_WEEKDAY, GENDERS, GLOBAL_STATUSES, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import PageTitle from "../../components/PageTitle";
import {GetGymClassSchedule} from "../../services/class.schedule.service";
import {NavLink, useParams} from "react-router-dom";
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
    TableHead,
    Typography
} from "@mui/material";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import * as React from "react";
import Link from "@mui/material/Link";
import {AdminContext} from "../../hooks/AdminContext";
import dayjs from "dayjs";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import {hasPermission} from "../../utils/permissions";

function ViewGymClassSchedule() {
    const adminContext = useContext(AdminContext)
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const [loading, setLoading] = useState(true);
    const { id } = useParams();
    const [record, setRecord] = useState({});
    const gymSelection = [ROLE.SUPER_ADMIN, ROLE.BRAND_ADMIN].includes(adminContext.admin.role.name.toLowerCase());
    const btn = {
        to: ROUTES.CLASS_SCHEDULE.EDIT(id),
        icon: <ModeEditIcon/>,
        show: hasPermission(PERMISSIONS.CLASS_SCHEDULE.UPSERT),
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{to:ROUTES.CLASS_SCHEDULE.LIST, name: 'Class Schedules' }, {name: 'View Class Schedule' }])
        GetGymClassSchedule(id).then((row) => {
            setRecord(row)
            setLoading(false)
        })
    }, []);
    return (
        <>
            <PageTitle title={'View Class Schedule'} backTo={ROUTES.CLASS_SCHEDULE.LIST} btn={btn}/>
            <Grid container spacing={2}>
                <Grid size={6}>
                    {loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :
                        <Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Class Schedule details</Typography>
                                <Divider/>
                                <TableContainer>
                                    <Table>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Class:</TableCell>
                                                <TableCell>
                                                    <Link component={NavLink} to={ROUTES.CLASS.VIEW(record.gymClass.id)} underline={'none'}>{record.gymClass.name}</Link>
                                                </TableCell>
                                            </TableRow>
                                            {
                                                gymSelection ?
                                                    <TableRow>
                                                        <TableCell sx={{fontWeight: 'bold'}}>Gym:</TableCell>
                                                        <TableCell>
                                                            <Link component={NavLink} to={ROUTES.GYM.VIEW(record.gym.id)} underline={'none'}>{record.gym.name}</Link>
                                                        </TableCell>
                                                    </TableRow>
                                                    : <></>
                                            }
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Start Date:</TableCell>
                                                <TableCell>{dayjs(record.startDate).format("MMM DD, YYYY")}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>End Date:</TableCell>
                                                <TableCell>{dayjs(record.endDate).format("MMM DD, YYYY")}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Durations:</TableCell>
                                                <TableCell>{record.duration} mins</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Spots:</TableCell>
                                                <TableCell>{record.spots}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Gender:</TableCell>
                                                <TableCell>{GENDERS[record.gender]}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Created:</TableCell>
                                                <TableCell>{ dayjs(record.createdAt).format("MMM DD, YYYY") + ' By ' + record.createdBy.fullName }</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Updated:</TableCell>
                                                <TableCell>{ record.lastUpdatedBy ? dayjs(record.updatedAt).format("MMM DD, YYYY") + ' By ' + record.lastUpdatedBy.fullName : '-' }</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{ fontWeight: 'bold' }}>Status:</TableCell>
                                                <TableCell><Chip label={record.status} color={ record.status === GLOBAL_STATUSES.ACTIVE ? 'success' : '' } /></TableCell>
                                            </TableRow>
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </CardContent>
                        </Card>
                    }
                </Grid>
                <Grid size={6}>
                    {
                        loading ?
                        <Box sx={{textAlign: 'center'}}>
                            <CircularProgress/>
                        </Box>
                        :<Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Pricing</Typography>
                                <Divider/>
                                <TableContainer>
                                    <Table>
                                        <TableBody>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold'}}>Permit Members:</TableCell>
                                                <TableCell>{record.gymMemberClient ? 'Yes' : 'No'}</TableCell>
                                            </TableRow>
                                            <TableRow>
                                                <TableCell sx={{fontWeight: 'bold', width: '300px'}}>Permit Non Members:</TableCell>
                                                <TableCell>{record.dropInClient ? 'Yes' : 'No'}</TableCell>
                                            </TableRow>
                                            {
                                                record.gymMemberClient ?
                                                    <TableRow>
                                                        <TableCell sx={{fontWeight: 'bold'}}>Member Price:</TableCell>
                                                        <TableCell>{record.gym.brand.country.currency.symbol+record.gymMemberClientPrice}</TableCell>
                                                    </TableRow>
                                                    :<></>
                                            }
                                            {
                                                record.dropInClient ?
                                                    <TableRow>
                                                        <TableCell sx={{fontWeight: 'bold'}}>Non Member Price:</TableCell>
                                                        <TableCell>{record.gym.brand.country.currency.symbol+record.dropInClientPrice}</TableCell>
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
                <Grid size={12}>
                    {
                        loading ?
                        <></>
                        : <Card>
                            <CardContent>
                                <Typography variant="h6" sx={{mb: 1.5, pl: 1.5}} color={'primary'}>Schedule</Typography>
                                <Divider/>
                                <TableContainer>
                                    <Table>
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Day</TableCell>
                                                <TableCell>Time</TableCell>
                                                <TableCell>Duration</TableCell>
                                                <TableCell>Gender</TableCell>
                                                <TableCell>Spots</TableCell>
                                                <TableCell>Instructors</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {
                                                record.schedule.map((e) => {
                                                    return (
                                                        <TableRow>
                                                            <TableCell>{DAY_TO_WEEKDAY[e.day]}</TableCell>
                                                            <TableCell>{dayjs(record.startDate+e.openTime).format("hh:mm A")}</TableCell>
                                                            <TableCell>{e.duration} mins</TableCell>
                                                            <TableCell>{GENDERS[e.gender]}</TableCell>
                                                            <TableCell>{e.spots}</TableCell>
                                                            <TableCell>
                                                                {e.instructors?.map((instructor) => (
                                                                    <Link component={NavLink} to={ROUTES.INSTRUCTOR.VIEW(instructor.id)} underline={'none'}>{instructor.fullName}</Link>
                                                                )).reduce((prev, curr) => [prev, ", ", curr])}
                                                            </TableCell>
                                                        </TableRow>
                                                    )
                                                })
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

export default ViewGymClassSchedule
