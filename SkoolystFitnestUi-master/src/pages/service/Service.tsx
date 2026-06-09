import {useEffect, useState, useContext} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {constants, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import IconButton from "@mui/material/IconButton";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import PageTitle from "../../components/PageTitle";
import {getAuthBrand, hasPermission} from "../../utils/permissions";
import {
    Box,
    Card,
    CardContent,
    Chip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableFooter,
    TableHead,
    TablePagination,
    TableRow,
    TextField,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import SearchForm from "../../components/SearchForm";
import Autocomplete from "@mui/material/Autocomplete";
import TableSpinner from "../../components/TableSpinner";
import NoRowsFound from "../../components/NoRowsFound";
import {GetServices} from "../../services/service.service";
import {NavLink} from "react-router-dom";
import {GetBrands} from "../../services/brand.service";
import {AdminContext} from "../../hooks/AdminContext";

function Service() {
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const adminContext = useContext(AdminContext)
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({totalPages: 0, totalResultCount: 0})
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);
    const [isBookable, setIsBookable] = useState('');
    const [searchText, setSearchText] = useState('');
    const [brands, setBrands] = useState([]);
    const brandSelection = [ROLE.SUPER_ADMIN].includes(adminContext.admin.role.name.toLowerCase());
    const [defaultBrandId, setDefaultBrandId] = useState(brandSelection ? {} : {value: getAuthBrand(), label: ''});
    const btn = {
        to: ROUTES.SERVICE.CREATE,
        label: 'Create Service',
        show: hasPermission(PERMISSIONS.SERVICE.UPSERT),
    }
    const columns = [
        { id: 'name', label: 'Name' },
        { id: 'serviceType', label: 'Type' },
        { id: 'totalCost', label: 'Total Cost' },
        { id: 'servicePack', label: 'Service Pack' },
        { id: 'isBookable', label: 'Booking Status', },
        { id: 'actions', label: 'Action' },
    ]

    const handleSearch = (value) => {
        setSearchText(value);
        setPage(0);
    };

    const handleBrandChange = (event: any, value: { value: string, label: string } | null) => {
        setDefaultBrandId(value)
    }

    const handleIsBookableChange = (e) => {
        setIsBookable(e.target.value)
        setPage(0);
    }

    const handleChangePage = (event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const fetchBrands = () => {
        GetBrands({limit:0}).then((brands:any) => {
            const { list } = brands
            const rows = list.map((e:any) => {
                return { value: e.id, label: e.name }
            })
            setBrands(rows)
            if(rows.length>0){
                setDefaultBrandId(rows[0])
            }
        }).catch((e) => {
            console.log(e.message)
        })
    }

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{name: 'Services' }])
    }, []);

    useEffect(() => {
        if(brandSelection){
            fetchBrands()
        }
    }, []);

    useEffect(() => {
        if(defaultBrandId?.value){
            fetchRows()
        }
    }, [page, isBookable, searchText, defaultBrandId]);

    const fetchRows = () => {
        if(!loading) setLoading(true)
        const params = { searchText, brandId: defaultBrandId.value, isBookable: isBookable ? isBookable === 'true' : undefined }
        GetServices({page:page+1}, params).then((services:any) => {
            const { list, paging } = services
            const rows = list.map((e:any) => {
                return {
                    name: e.name,
                    serviceType: e.serviceType.replace('_SESSION',''),
                    totalCost: e.brand.country.currency.symbol+e.totalCost,
                    servicePack: <Chip label={e.servicePack ? 'Yes' : 'No'}/>,
                    isBookable: <Chip label={e.isBookable ? 'Open' : 'Close'}/>,
                    actions: <>
                        <IconButton component={NavLink} to={ROUTES.SERVICE.VIEW(e.id)} color={'info'}>
                            <VisibilityIcon/>
                        </IconButton>
                        { hasPermission(PERMISSIONS.SERVICE.UPSERT) ?
                            <IconButton component={NavLink} color={'warning'} to={ROUTES.SERVICE.EDIT(e.id)}>
                                <ModeEditIcon/>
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

    return (
        <>
            <PageTitle title={'Services'} to={ROUTES.SERVICE.CREATE} btn={btn}/>
            <Card sx={{mb:3}}>
                <CardContent sx={{p:3}}>
                    <Grid container spacing={2}>
                        <Grid size={3}>
                            <SearchForm callback={handleSearch} label={'Search Services'}/>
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
                                <InputLabel>Booking Status</InputLabel>
                                <Select label="Booking Status" onChange={handleIsBookableChange}>
                                    <MenuItem value={''}>ANY</MenuItem>
                                    <MenuItem value={'true'}>Open</MenuItem>
                                    <MenuItem value={'false'}>Close</MenuItem>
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

export default Service
