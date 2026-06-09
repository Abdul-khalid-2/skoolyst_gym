import {useEffect, useState, useContext} from 'react'
import {BreadcrumbContext} from '../../hooks/BreadcrumbContext';
import {constants, GLOBAL_STATUSES, PERMISSIONS, ROLE, ROUTES} from "../../utils/constants";
import IconButton from "@mui/material/IconButton";
import VisibilityIcon from "@mui/icons-material/Visibility";
import ModeEditIcon from "@mui/icons-material/ModeEdit";
import PageTitle from "../../components/PageTitle";
import {getAuthBrand, hasPermission, hasRole} from "../../utils/permissions";
import {
    Box,
    Card,
    CardContent,
    FormControl, InputLabel, MenuItem,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableFooter,
    TableHead,
    TablePagination,
    TableRow,
    TextField
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import SearchForm from "../../components/SearchForm";
import Autocomplete from "@mui/material/Autocomplete";
import TableSpinner from "../../components/TableSpinner";
import NoRowsFound from "../../components/NoRowsFound";
import {GetPaymentPlans} from "../../services/payment.plan.service";
import {NavLink} from "react-router-dom";
import {GetBrands} from "../../services/brand.service";
import Select from "@mui/material/Select";
import {AdminContext} from "../../hooks/AdminContext";

function PaymentPlan() {
    const breadcrumbContext:any = useContext(BreadcrumbContext)
    const adminContext = useContext(AdminContext)
    const [page, setPage] = useState(0);
    const [paging, setPaging] = useState({totalPages: 0, totalResultCount: 0})
    const [loading, setLoading] = useState(true);
    const [rows, setRows] = useState([]);
    const [searchText, setSearchText] = useState('');
    const brandSelection = [ROLE.SUPER_ADMIN].includes(adminContext.admin.role.name.toLowerCase());
    const [defaultBrandId, setDefaultBrandId] = useState(brandSelection ? {} : {value: getAuthBrand(), label: ''});
    const [brands, setBrands] = useState([]);
    const [status, setStatus] = useState(GLOBAL_STATUSES.ACTIVE);
    const btn = {
        to: ROUTES.PAYMENT_PLAN.CREATE,
        label: 'Create Payment Plan',
        show: hasPermission(PERMISSIONS.PAYMENT_PLAN.UPSERT),
    }
    const columns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'membershipPlan', label: 'Membership Plan', minWidth: 170 },
        { id: 'price', label: 'Price', minWidth: 170 },
        { id: 'planGroup', label: 'Plan Group', minWidth: 170 },
        { id: 'actions', label: 'Action', minWidth: 100 },
    ]

    const handleSearch = (value) => {
        setSearchText(value);
        setPage(0);
    };

    const handleBrandChange = (event: any, value: { value: string, label: string, countryId: string } | null) => {
        if(hasRole(ROLE.SUPER_ADMIN)){
            setDefaultBrandId({label: value?.label, value: value?.value})
        }
    }

    const fetchBrands = () => {
        GetBrands({limit:0}).then(({list}:any) => {
            const brands = list.map((e:any) => {
                return { value: e.id, label: e.name, countryId: e.country.id }
            })
            setBrands(brands)
            if(brands.length>0){
                setDefaultBrandId(brands[0])
            }
        }).catch((e) => {
            console.log(e.message)
        })
    }

    const handleChangePage = (event: unknown, newPage: number) => {
        setPage(newPage);
    };

    const handleStatusChange = (event) => {
        setStatus(event.target.value);
        setPage(0);
    };

    useEffect(() => {
        breadcrumbContext.setBreadcrumb([{name: 'Payment Plans' }])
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
    }, [page, status, searchText, defaultBrandId]);

    const fetchRows = () => {
        if(!loading) setLoading(true)
        const params = { searchText, status, brandId: defaultBrandId?.value }
        if(!status) delete params.status
        GetPaymentPlans({page:page+1}, params).then((membershipPlans:any) => {
            const { list, paging } = membershipPlans
            const rows = list.map((e:any) => {
                return {
                    name: e.name,
                    membershipPlan: e.membershipPlan.name,
                    price: e.membershipPlan.group.brand.country.currency.symbol+e.price,
                    planGroup: e.membershipPlan.group.name,
                    actions: <>
                        <IconButton component={NavLink} to={ROUTES.PAYMENT_PLAN.VIEW(e.id)} color={'info'}>
                            <VisibilityIcon/>
                        </IconButton>
                        { hasPermission(PERMISSIONS.PAYMENT_PLAN.UPSERT) ?
                            <IconButton component={NavLink} color={'warning'} to={ROUTES.PAYMENT_PLAN.EDIT(e.id)}>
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
            <PageTitle title={'Payment Plans'} to={ROUTES.PAYMENT_PLAN.CREATE} btn={btn}/>
            <Card sx={{mb:3}}>
                <CardContent sx={{p:3}}>
                    <Grid container spacing={2}>
                        <Grid size={3}>
                            <SearchForm callback={handleSearch} label={'Search Payment Plans'}/>
                        </Grid>
                        {
                            brandSelection ?
                                <>
                                    <Grid size={3}>
                                        <Autocomplete
                                            id="brands-dd"
                                            options={brands}
                                            getOptionLabel={(option) => option.label || ''}
                                            value={defaultBrandId}
                                            onChange={handleBrandChange}
                                            disableClearable
                                            renderInput={(params) => <TextField disabled={!brands.length} variant="standard" {...params} label="Brands" />}
                                        />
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
                                </>
                                : <></>
                        }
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

export default PaymentPlan