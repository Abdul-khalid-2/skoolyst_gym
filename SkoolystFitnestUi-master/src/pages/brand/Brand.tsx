import {useEffect, useState, useContext} from 'react'
import {Card, Box, CardContent, InputLabel, FormControl, Chip} from '@mui/material';
import {MenuItem, Table, TableBody, TableFooter, TableCell, TableContainer, TableHead, TablePagination, TableRow} from '@mui/material';
import {NavLink} from "react-router-dom";
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {ROUTES, GLOBAL_STATUSES, constants, PERMISSIONS} from "../../utils/constants";
import Grid from "@mui/material/Grid2";
import Select from "@mui/material/Select";
import {GetBrands} from "../../services/brand.service";
import VisibilityIcon from '@mui/icons-material/Visibility';
import ModeEditIcon from '@mui/icons-material/ModeEdit';
import IconButton from "@mui/material/IconButton";
import TableSpinner from "../../components/TableSpinner";
import SearchForm from "../../components/SearchForm";
import PageTitle from "../../components/PageTitle";
import {hasPermission} from "../../utils/permissions";
import NoRowsFound from "../../components/NoRowsFound";
import EditLocationAltIcon from '@mui/icons-material/EditLocationAlt';

function Brand() {
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({totalPages: 0, totalResultCount: 0})
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);
    const btn = {
        to: ROUTES.BRAND.CREATE,
        label: 'Create Brand',
        show: hasPermission(PERMISSIONS.BRAND.CREATE),
    }

    const [status, setStatus] = useState('');
    const [searchText, setSearchText] = useState('');
    const columns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'country', label: 'Country', minWidth: 170 },
        { id: 'gymCount', label: 'Gyms', minWidth: 100 },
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

    const fetchRows = () => {
        if(!loading) setLoading(true)
        const params = { searchText, status }
        if(!status) delete params.status
        GetBrands({page:page+1}, params).then((brands:any) => {
            const { list, paging } = brands
            const rows = list.map((e:any) => {
                return {
                    name: e.name,
                    country: e.country.name,
                    gymCount: Number(e.gyms.length) || 0,
                    status: <Chip label={e.status} color={ e.status === GLOBAL_STATUSES.ACTIVE ? 'success' : '' } />,
                    actions: <>
                        <IconButton component={NavLink} to={ROUTES.BRAND.VIEW(e.id)} color={'info'}>
                            <VisibilityIcon/>
                        </IconButton>
                        { hasPermission(PERMISSIONS.BRAND.UPDATE) ?
                            <>
                                <IconButton component={NavLink} color={'warning'} to={ROUTES.BRAND.EDIT(e.id)}>
                                    <ModeEditIcon/>
                                </IconButton>
                                <IconButton component={NavLink} color={'triadic'} to={ROUTES.BRAND.ACTIVATION(e.id)}>
                                    <EditLocationAltIcon/>
                                </IconButton>
                            </>
                          : <></>
                        }
                    </>
                }
            })
            setRows(rows)
            setPaging(paging)
            setLoading(false)
        }).catch((e) => {
            setLoading(false)
        })
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{name: 'Brands' }])
    }, []);

    useEffect(() => {
        fetchRows()
    }, [page, status, searchText]);

    return (
        <>
            <PageTitle title={'Brands'} to={ROUTES.BRAND.CREATE} btn={btn}/>
            <Card sx={{mb:3}}>
                <CardContent sx={{p:3}}>
                    <Grid container spacing={2}>
                        <Grid size={3}>
                            <SearchForm callback={handleSearch} label={'Search Brands'}/>
                        </Grid>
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
export default Brand