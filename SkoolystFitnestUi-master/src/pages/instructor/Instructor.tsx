import {useEffect, useState, useContext} from 'react'
import {Card, Box, CardContent, TextField, InputLabel, FormControl, Chip, TableFooter} from '@mui/material';
import {MenuItem, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow} from '@mui/material';
import {NavLink} from "react-router-dom";
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {constants, GENDERS, GLOBAL_STATUSES, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import Grid from "@mui/material/Grid2";
import Select from "@mui/material/Select";
import Autocomplete from "@mui/material/Autocomplete";
import {getAuthGym, hasPermission} from "../../utils/permissions";
import {GetGyms} from "../../services/gym.service";
import {GetInstructors} from "../../services/instructor.service";
import IconButton from "@mui/material/IconButton";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import PageTitle from "../../components/PageTitle";
import SearchForm from "../../components/SearchForm";
import TableSpinner from "../../components/TableSpinner";
import NoRowsFound from "../../components/NoRowsFound";
import {AdminContext} from "../../hooks/AdminContext";
import AltRouteIcon from '@mui/icons-material/AltRoute';

function Instructor() {
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const adminContext = useContext(AdminContext)
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({totalPages: 0, totalResultCount: 0})
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);
    const [gyms, setGyms] = useState([]);
    const gymSelection = [ROLE.SUPER_ADMIN, ROLE.BRAND_ADMIN].includes(adminContext.admin.role.name.toLowerCase());
    const [defaultGymId, setDefaultGymId] = useState(gymSelection ? {} : {value: getAuthGym(), label: ''});
    const btn = {
        to: ROUTES.INSTRUCTOR.CREATE,
        label: 'Create Instructor',
        show: hasPermission(PERMISSIONS.INSTRUCTOR.UPSERT),
    }

    const [status, setStatus] = useState(GLOBAL_STATUSES.ACTIVE);
    const [searchText, setSearchText] = useState('');
    const columns = [
        { id: 'fullName', label: 'Name', minWidth: 170 },
        { id: 'phone', label: 'Phone', minWidth: 170 },
        { id: 'gender', label: 'Gender', minWidth: 170 },
        { id: 'status', label: 'Status', minWidth: 100 },
        { id: 'actions', label: 'Action', minWidth: 100 },
    ]

    const handleChangePage = (event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleStatusChange = (event) => {
        setStatus(event.target.value);
        setPage(0);
    };

    const handleSearch = (value) => {
        setSearchText(value);
        setPage(0);
    };

    const handleGymChange = (event: any, value: { value: string, label: string } | null) => {
        setDefaultGymId(value)
    }

    const fetchRows = () => {
        if(!loading) setLoading(true)
        const params = { searchText, status, gymId: defaultGymId.value }
        GetInstructors({page:page+1}, params).then((instructors:any) => {
            const { list, paging } = instructors
            const rows = list.map((e:any) => {
                return {
                    fullName: e.fullName,
                    phone: e.phone,
                    gender: GENDERS[e.gender],
                    status: <Chip label={e.status} color={ e.status === GLOBAL_STATUSES.ACTIVE ? 'success' : '' } />,
                    actions: <>
                        <IconButton component={NavLink} to={ROUTES.INSTRUCTOR.VIEW(e.id)} color={'info'}>
                            <VisibilityIcon/>
                        </IconButton>
                        { hasPermission(PERMISSIONS.INSTRUCTOR.UPSERT) ?
                            <IconButton component={NavLink} color={'warning'} to={ROUTES.INSTRUCTOR.EDIT(e.id)}>
                                <ModeEditIcon/>
                            </IconButton>
                            : <></>
                        }
                        { hasPermission(PERMISSIONS.PT_COMMISSION.VIEW) ?
                            <IconButton component={NavLink} color={'primary'} to={ROUTES.PT_COMMISSION.VIEW(e.id)}>
                                <AltRouteIcon/>
                            </IconButton>
                            : <></>
                        }
                    </>
                }
            })
            setRows(rows)
            setPaging(paging)
            setLoading(false)
        }).catch(() => {
            setLoading(false)
        })
    }

    const fetchGyms = () => {
        GetGyms({limit:0},{status: GLOBAL_STATUSES.ACTIVE}).then((brands:any) => {
            const { list } = brands
            const rows = list.map((e:any) => {
                return { value: e.id, label: e.name }
            })
            setGyms(rows)
            if(rows.length>0){
                setDefaultGymId(rows[0])
            }
        }).catch((e) => {
            console.log(e.message)
        })
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{name: 'Instructors' }])
    }, []);

    useEffect(() => {
        if(gymSelection){
            fetchGyms()
        }
    }, []);

    useEffect(() => {
        if(defaultGymId?.value){
            fetchRows()
        }
    }, [page, status, searchText, defaultGymId]);

    return (
        <>
            <PageTitle title={'Instructors'} to={ROUTES.INSTRUCTOR.CREATE} btn={btn}/>
            <Card sx={{mb:3}}>
                <CardContent sx={{p:3}}>
                    <Grid container spacing={2}>
                        <Grid size={3}>
                            <SearchForm callback={handleSearch} label={'Search Instructors'}/>
                        </Grid>
                        {
                            gymSelection ?
                                <Grid size={3}>
                                    <Autocomplete
                                        id="gyms-dd"
                                        options={gyms}
                                        getOptionLabel={(option) => option.label || ''}
                                        onChange={handleGymChange}
                                        value={defaultGymId}
                                        disableClearable
                                        renderInput={(params) => <TextField disabled={!gyms.length} variant="standard" {...params} label="Gym" />}
                                    />
                                </Grid>
                                : <></>
                        }
                        <Grid size={3}>
                            <FormControl variant={'standard'} fullWidth={true}>
                                <InputLabel>Status</InputLabel>
                                <Select label="Status" onChange={handleStatusChange} value={status}>
                                    <MenuItem value={''}>ANY</MenuItem>
                                    { Object.keys(GLOBAL_STATUSES).map((key:string) => {
                                        return (<MenuItem selected={status === key} value={key} key={key}>{key}</MenuItem>)
                                    }) }
                                </Select>
                            </FormControl>
                        </Grid>
                    </Grid>
                </CardContent>
            </Card>
            <Card>
                <CardContent sx={{p:3}}>
                    <Box>
                        <TableContainer sx={{ maxHeight: 440 }}>
                            <Table stickyHeader aria-label="sticky table">
                                <TableHead>
                                    <TableRow>
                                        {columns.map((column) => (
                                            <TableCell
                                                key={column.id}
                                                align={column?.align}
                                                style={{ minWidth: column.minWidth }}>
                                                {column.label}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>
                                <TableBody >
                                    <>
                                        {rows
                                            .map((row) => {
                                                return (
                                                    <TableRow hover role="checkbox" key={Math.random()} sx={{opacity: loading ? 0.2 : 1 }}>
                                                        {columns.map((column) => {
                                                            const value = row[column.id];
                                                            return (
                                                                <TableCell key={Math.random()} align={column.align}>{value}</TableCell>
                                                            );
                                                        })}
                                                    </TableRow>
                                                );
                                            })
                                        }
                                        <TableSpinner loading={loading} colSpan={columns.length} rowCount={rows.length}/>
                                        <NoRowsFound loading={loading} colSpan={columns.length} rowCount={rows.length}/>
                                    </>
                                </TableBody>
                                <TableFooter>
                                    {loading ? <TableSpinner colSpan={columns.length}/> : <></>}
                                </TableFooter>
                            </Table>
                        </TableContainer>
                        <TablePagination
                            component="div"
                            count={paging.totalResultCount}
                            rowsPerPage={constants.PER_PAGE}
                            page={page}
                            onPageChange={handleChangePage}
                            rowsPerPageOptions={[]}
                        />
                    </Box>
                </CardContent>
            </Card>
        </>
    )
}
export default Instructor