import {Box, Chip, Table, TableBody, TableCell, TableContainer, TableRow} from "@mui/material";
import * as React from "react";
import Link from "@mui/material/Link";
import {NavLink} from "react-router-dom";
import {CHAMPION_TYPE, MEMBERSHIP_STATUS, ROUTES} from "../../utils/constants";
import dayjs from "dayjs";
import {capitalize} from "lodash";

function ViewMembership({record,customer,statusColor}) {
    return (
        <Box sx={{ width: 400 }}>
            <TableContainer>
                <Table>
                    <TableBody>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Name</TableCell>
                            <TableCell><Link component={NavLink} to={ROUTES.MEMBERSHIP_PLAN.VIEW(record.membershipPlanId)} underline={'none'}>{record.membershipPlan.name}</Link></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Joining Date</TableCell>
                            <TableCell>{dayjs(record.startDate).format("MMM DD, YYYY hh:mm A")}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Valid Till</TableCell>
                            <TableCell>{ record.endDate ? dayjs(record.endDate).format("MMM DD, YYYY hh:mm A") : '-'}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Status</TableCell>
                            <TableCell><Chip label={record.pendingAmount && record.status === MEMBERSHIP_STATUS.PENDING_PAYMENT ? 'Partially Paid' : MEMBERSHIP_STATUS[record.status] } color={ statusColor(record.status) } /></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Scope</TableCell>
                            <TableCell><Chip label={capitalize(record.championType) || 'Local'} /></TableCell>
                        </TableRow>
                        {
                            record.championType ?
                                <>
                                    <TableRow>
                                        <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Recognition</TableCell>
                                        <TableCell>{
                                            record.championType === CHAMPION_TYPE.DOMESTIC ? 'All domestic branches' :
                                                <>
                                                    {record.customGyms.map((gym, index) => (
                                                        <Link component={NavLink} to={ROUTES.GYM.VIEW(gym.id)} underline={'none'}>
                                                            {gym.name}{index < record.customGyms.length - 1 ? ', ' : ''}
                                                        </Link>
                                                    ))}
                                                </>
                                        }
                                        </TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Source Gym</TableCell>
                                        <TableCell><Link component={NavLink} to={ROUTES.GYM.VIEW(record.gym.id)} underline={'none'}>{record.gym.name}</Link></TableCell>
                                    </TableRow>
                                </>
                            :<></>
                        }
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Payment Plan</TableCell>
                            <TableCell><Link component={NavLink} to={ROUTES.PAYMENT_PLAN.VIEW(record.paymentPlanId)} underline={'none'}>{record.paymentPlan.name}</Link></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Joining Fee</TableCell>
                            <TableCell>{ customer.country.currency.symbol+record.joiningFee }</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Price</TableCell>
                            <TableCell>{ customer.country.currency.symbol+record.price }</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Subtotal</TableCell>
                            <TableCell>{ customer.country.currency.symbol+record.subtotal }</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>{customer.country.taxName + ' (' +record.taxRate+ '%)'}</TableCell>
                            <TableCell>{ customer.country.currency.symbol + record.totalTax }</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Discount</TableCell>
                            <TableCell>{ record.discountedAmount ? customer.country.currency.symbol+record.discountedAmount : 0 }</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Total</TableCell>
                            <TableCell>{ customer.country.currency.symbol+record.total }</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Sales</TableCell>
                            <TableCell>{ dayjs(record.createdAt).format("MMM DD, YYYY")} By <Link component={NavLink} to={ROUTES.ADMIN.VIEW(record.createdBy.id)} underline={'none'}>{record.createdBy.fullName}</Link></TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    )
}

export default ViewMembership