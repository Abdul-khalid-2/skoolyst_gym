import {useEffect, useState, useContext} from 'react'
import {Card, Box, CardContent, InputLabel, FormControl, Chip, Autocomplete, TableHead, TextField} from '@mui/material';
import {MenuItem, Table, TableBody, TableFooter, TableCell, TableContainer, TablePagination, TableRow} from '@mui/material';
import {NavLink} from "react-router-dom";
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {ROUTES, GLOBAL_STATUSES, constants, PERMISSIONS, ROLE} from "../../utils/constants";
import Grid from "@mui/material/Grid2";
import Select from "@mui/material/Select";
import {GetGyms} from "../../services/gym.service";
import {GetBrands} from "../../services/brand.service";
import VisibilityIcon from '@mui/icons-material/Visibility';
import ModeEditIcon from '@mui/icons-material/ModeEdit';
import IconButton from "@mui/material/IconButton";
import TableSpinner from "../../components/TableSpinner";
import NoRowsFound from "../../components/NoRowsFound";
import SearchForm from "../../components/SearchForm";
import PageTitle from "../../components/PageTitle";
import {getAuthBrand, hasPermission} from "../../utils/permissions";
import {AdminContext} from "../../hooks/AdminContext";
import SettingsSuggestIcon from '@mui/icons-material/SettingsSuggest';

function Gym() {
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const adminContext = useContext(AdminContext)
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({totalPages: 0, totalResultCount: 0})
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);
    const [brands, setBrands] = useState([]);
    const brandSelection = [ROLE.SUPER_ADMIN].includes(adminContext.admin.role.name.toLowerCase());
    const [defaultBrandId, setDefaultBrandId] = useState(brandSelection ? {} : {value: getAuthBrand(), label: ''});
    const btn = {
        to: ROUTES.GYM.CREATE,
        label: 'Create Gym',
        show: hasPermission(PERMISSIONS.GYM.CREATE),
    }

    const [status, setStatus] = useState('');
    const [searchText, setSearchText] = useState('');
    const columns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'brand', label: 'Brand', minWidth: 170 },
        { id: 'country', label: 'Country', minWidth: 170 },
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

    const handleBrandChange = (event: any, value: { value: string, label: string } | null) => {
        setDefaultBrandId(value)
    }

    const fetchRows = () => {
        if(!loading) setLoading(true)
        const params = { searchText, status, brandId: defaultBrandId.value, }
        if(!status) delete params.status
        GetGyms({page:page+1}, params).then((gyms:any) => {
            const { list, paging } = gyms
            const rows = list.map((e:any) => {
                return {
                    name: e.name,
                    brand: e.brand.name,
                    country: e.brand.country.name,
                    status: <Chip label={e.status} color={ e.status === GLOBAL_STATUSES.ACTIVE ? 'success' : '' } />,
                    actions: <>
                        <IconButton component={NavLink} color={'info'} to={ROUTES.GYM.VIEW(e.id)}>
                            <VisibilityIcon/>
                        </IconButton>
                        { hasPermission(PERMISSIONS.GYM.UPDATE) ?
                            <>
                                <IconButton component={NavLink} color={'warning'} to={ROUTES.GYM.EDIT(e.id)}>
                                    <ModeEditIcon/>
                                </IconButton>
                                <IconButton component={NavLink} to={ROUTES.GYM.OPTIONS(e.id)}>
                                    <SettingsSuggestIcon/>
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
        }).catch(() => {
            setLoading(false)
        })
    }

    const fetchBrands = () => {
        GetBrands({limit:0}).then((brands:any) => {
            const { list } = brands
            const rows = list.map((e:any) => {
                return { value: e.id, label: e.name }
            })
            setBrands(rows)
        }).catch((e) => {
            console.log(e.message)
        })
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{name: 'Gyms' }])
    }, []);

    useEffect(() => {
        if(brandSelection){
            fetchBrands()
        }
    }, []);

    useEffect(() => {
        fetchRows()
    }, [page, status, searchText, defaultBrandId]);

    return (
        <>
            <PageTitle title={'Gyms'} to={ROUTES.GYM.CREATE} btn={btn}/>
            <Card sx={{mb:3}}>
                <CardContent sx={{p:3}}>
                    <Grid container spacing={2}>
                        <Grid size={3}>
                            <SearchForm callback={handleSearch} label={'Search Gyms'}/>
                        </Grid>
                        {
                            brandSelection ?
                                <Grid size={3}>
                                    <Autocomplete
                                        id="brands-dd"
                                        options={brands}
                                        getOptionLabel={(option) => option.label || ''}
                                        onChange={handleBrandChange}
                                        value={defaultBrandId}
                                        disableClearable
                                        renderInput={(params) => <TextField disabled={!brands.length} variant="standard" {...params} label="Brand" />}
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
export default Gym