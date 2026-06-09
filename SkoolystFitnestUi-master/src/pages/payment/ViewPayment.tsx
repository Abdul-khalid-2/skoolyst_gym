import {Table, TableCell, TableContainer, TableRow, TableBody, Box, Chip} from "@mui/material";
import {useEffect, useState} from "react";
import {CUSTOMER_TABS, ORDER_TYPE, ORDER_TYPE_NAME, PAYMENT_METHOD, PAYMENT_STATUS, ROUTES} from "../../utils/constants";
import {floor,round,toInteger} from "lodash";
import dayjs from "dayjs";
import {NavLink} from "react-router-dom";
import Link from "@mui/material/Link";

function ViewPayment({payment}) {
    const [name, setName] = useState('');
    const [nameLink, setNameLink] = useState('');
    const [grandTotal, setGrandTotal] = useState(0);

    const statusColor = (status) => {
        switch (status) {
            case PAYMENT_STATUS.SUCCESS:
                return 'success'
            case PAYMENT_STATUS.PENDING:
            case PAYMENT_STATUS.REFUNDED:
            case PAYMENT_STATUS.PENDING_PAYMENT:
                return 'warning'
            case PAYMENT_STATUS.FAILURE:
                return 'error'
            default:
                return ''
        }
    }

    useEffect(() => {
        if(payment.orderType === ORDER_TYPE.PRIVATE_COACH){
            setName(payment.orderPrivateCoach.name)
            setNameLink(ROUTES.SERVICE.VIEW(payment.orderPrivateCoach.sessionContract.serviceId))
            setGrandTotal(payment.orderPrivateCoach.total)
        }else if(payment.orderType === ORDER_TYPE.GYM_CLASS) {
            setName(payment.orderGymClass.name)
            setNameLink(ROUTES.CLASS_SCHEDULE.VIEW(payment.orderGymClass.scheduleGroupId))
            setGrandTotal(payment.amount)
        }else if([ORDER_TYPE.MEMBERSHIP,ORDER_TYPE.CANCEL_MEMBERSHIP].includes(payment.orderType)) {
            setName(payment.membership.name)
            setNameLink(ROUTES.MEMBERSHIP_PLAN.VIEW(payment.membership.membershipPlanId))
            setGrandTotal(payment.amount)
        }
    },[payment])
    return (
        <Box sx={{ width: 400 }}>
            <TableContainer>
                <Table>
                    <TableBody>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Invoice No.</TableCell>
                            <TableCell>{payment.invoiceNo}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Order Type</TableCell>
                            <TableCell>{ORDER_TYPE_NAME[payment.orderType]}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Name</TableCell>
                            <TableCell><Link component={NavLink} to={nameLink} underline={'none'}>{name}</Link></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Customer</TableCell>
                            <TableCell><Link component={NavLink} to={ROUTES.CUSTOMER.TAB(payment.customer.id,CUSTOMER_TABS.DETAILS)} underline={'none'}>{payment.customer.fullName}</Link></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Subtotal</TableCell>
                            <TableCell>{payment.currencySymbol+payment.subtotal}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Tax ({floor(payment.taxRate, 2) % 1 === 0  ? toInteger(payment.taxRate)  : round(payment.taxRate, 2)}%)</TableCell>
                            <TableCell>{payment.currencySymbol+payment.totalTax}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Discount</TableCell>
                            <TableCell>{payment.currencySymbol+payment.discountedAmount}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Grand Total</TableCell>
                            <TableCell>{payment.currencySymbol+grandTotal}</TableCell>
                        </TableRow>
                        {
                            payment.isSplitPayment ?
                                <>
                                    <TableRow>
                                        <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Total Paid</TableCell>
                                        <TableCell>{payment.currencySymbol+payment.amount}</TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Total Dues</TableCell>
                                        <TableCell>{payment.currencySymbol+payment.pendingAmount}</TableCell>
                                    </TableRow>
                                </>
                                :<></>
                        }
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Payment Status</TableCell>
                            <TableCell><Chip label={payment.paymentStatus} color={statusColor(payment.paymentStatus)} /></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Payment Mode</TableCell>
                            <TableCell>{PAYMENT_METHOD[payment.paymentMethod.paymentScheme]}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Payment Time</TableCell>
                            <TableCell>{dayjs(payment.createdAt).format("MMM DD, YYYY hh:mm A")}</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Placed By</TableCell>
                            <TableCell><Link component={NavLink} to={ROUTES.ADMIN.VIEW(payment.createdBy.id)} underline={'none'}>{payment.createdBy.fullName}</Link></TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </TableContainer>
        </Box>
    )
}
export default ViewPayment