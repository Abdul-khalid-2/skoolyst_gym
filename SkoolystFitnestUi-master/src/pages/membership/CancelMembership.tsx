import {
    Box,
    Table,
    TableBody,
    TableFooter,
    TableCell,
    TableContainer,
    FormLabel,
    TableRow,
    FormControl,
    FormControlLabel,
    RadioGroup,
    Radio, FormHelperText,
} from "@mui/material";
import * as React from "react";
import Link from "@mui/material/Link";
import {NavLink} from "react-router-dom";
import {isEmpty} from "lodash";
import {REFUND_TYPE, REFUND_TYPE_NAMES, ROUTES} from "../../utils/constants";
import {useContext} from "react";
import {Controller, useForm} from "react-hook-form";
import FormInput from "../../components/FormInput";
import LoadingButton from "@mui/lab/LoadingButton";
import {decimalOnly} from "../../utils/validations";
import {displayAmount} from "../../utils/format";
import {AdminContext} from "../../hooks/AdminContext";
import InputAdornment from "@mui/material/InputAdornment";

function CancelMembership({record,customer,loading,callback}) {
    const adminContext = useContext(AdminContext)
    const defaultValues = {
        membershipId: '',
        refundType: '',
        refundAmount: ''
    }
    const currency = {
        code: adminContext.admin.currency?.code || '',
        symbol: adminContext.admin.currency?.symbol || ''
    }
    const {control, handleSubmit, watch, reset} = useForm({
        mode: "onChange",
        defaultValues
    })
    const refundType = watch('refundType')
    const onSubmit = async (data) => {
        const _data = {}
        for (const key of Object.keys(defaultValues)) {
            switch (key) {
                case 'membershipId':
                    data[key] = record.id
                    break
                case 'refundAmount':
                    data[key] = refundType === REFUND_TYPE.FULL_REFUND ? parseFloat(record.total) : parseFloat(data[key])
                    break
            }
            _data[key] = data[key]
        }
        callback(_data)
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Box sx={{ width: 400 }}>
                <TableContainer>
                    <Table>
                        <TableBody>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Name</TableCell>
                                <TableCell><Link component={NavLink} to={ROUTES.MEMBERSHIP_PLAN.VIEW(record.membershipPlanId)} underline={'none'}>{record.membershipPlan.name}</Link></TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Joining Fee</TableCell>
                                <TableCell>{ displayAmount(customer.country.currency,record.joiningFee) }</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Price</TableCell>
                                <TableCell>{ displayAmount(customer.country.currency,record.price) }</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Subtotal</TableCell>
                                <TableCell>{ displayAmount(customer.country.currency,record.subtotal) }</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Subtotal</TableCell>
                                <TableCell>{ displayAmount(customer.country.currency,record.discountedAmount) }</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Tax Rate</TableCell>
                                <TableCell>{ record.taxRate+'%' }</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Total Tax</TableCell>
                                <TableCell>{ displayAmount(customer.country.currency,record.totalTax) }</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell sx={{color:'primary.main', fontWeight: 'bold'}}>Grand total</TableCell>
                                <TableCell>{ displayAmount(customer.country.currency,record.total) }</TableCell>
                            </TableRow>
                        </TableBody>
                        <TableFooter>
                            <TableRow>
                                <TableCell colSpan={4}>
                                    <Controller name="refundType" control={control}
                                        rules={{
                                            required: {
                                                value: "required",
                                                message: "Refund option is required"
                                            },
                                        }}
                                        render={({ field, fieldState: { error } }) => (
                                            <FormControl error={!!error}>
                                                <FormLabel>Refund Options</FormLabel>
                                                <RadioGroup row {...field}>
                                                    <FormControlLabel value={REFUND_TYPE.NO_REFUND} control={<Radio checked={refundType === REFUND_TYPE.NO_REFUND}/>} label={REFUND_TYPE_NAMES[REFUND_TYPE.NO_REFUND]}/>
                                                    <FormControlLabel value={REFUND_TYPE.FULL_REFUND} control={<Radio checked={refundType === REFUND_TYPE.FULL_REFUND}/>} label={REFUND_TYPE_NAMES[REFUND_TYPE.FULL_REFUND]}/>
                                                    <FormControlLabel value={REFUND_TYPE.CUSTOM} control={<Radio checked={refundType === REFUND_TYPE.CUSTOM}/>} label={REFUND_TYPE_NAMES[REFUND_TYPE.CUSTOM]}/>
                                                </RadioGroup>
                                                {error && <FormHelperText sx={{ml:0}}>{error.message}</FormHelperText>}
                                            </FormControl>
                                        )}
                                    />
                                </TableCell>
                            </TableRow>
                            {
                                refundType === REFUND_TYPE.CUSTOM ?
                                    <TableRow>
                                        <TableCell colSpan={4}>
                                            <Controller name="refundAmount" control={control}
                                                rules={{
                                                    validate: (value) => {
                                                        if (refundType === REFUND_TYPE.CUSTOM && isEmpty(value)) {
                                                            return "Amount is required";
                                                        }
                                                        if (refundType === REFUND_TYPE.CUSTOM && !isEmpty(value) && value>record.total) {
                                                            return "Amount exceeds actual price";
                                                        }
                                                        return true;
                                                    }
                                                }}
                                                render={({ field, fieldState: { error } }) => (
                                                    <FormInput fullWidth={true} error={error} field={field} value={field.value || ''} label={'Amount'} onInput={decimalOnly} InputProps={{
                                                        startAdornment: <InputAdornment position="start">{currency.symbol}</InputAdornment>,
                                                    }}/>
                                                )}
                                            />
                                        </TableCell>
                                    </TableRow>
                                :<></>
                            }
                            <TableRow>
                                <TableCell colSpan={4}>
                                    <LoadingButton variant="contained" type="submit" fullWidth={true} loading={loading} disabled={loading}>Cancel Membership</LoadingButton>
                                </TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </TableContainer>
            </Box>
        </form>
    )
}

export default CancelMembership