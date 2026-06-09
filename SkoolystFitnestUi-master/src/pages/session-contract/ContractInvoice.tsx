import {
    Box,
    Table,
    TableHead,
    TableBody,
    TableCell,
    TableContainer,
    TableRow,
    TableFooter,
    FormControl, InputLabel, MenuItem, FormHelperText, FormLabel, RadioGroup, FormControlLabel, Radio
} from '@mui/material';
import CircularProgress from "@mui/material/CircularProgress";
import {useEffect, useState} from "react";
import {BillingTotal} from "../../services/payment.service";
import {DISCOUNT_TYPE, PAYMENT_METHOD, ORDER_TYPE, PAYMENT_OPTION} from "../../utils/constants";
import {isEmpty} from "lodash";
import LoadingButton from "@mui/lab/LoadingButton";
import {Controller, useForm} from "react-hook-form";
import Select from "@mui/material/Select";
import FormInput from "../../components/FormInput";
import {decimalOnly} from "../../utils/validations";

function ContractInvoice({customerId, sessionContractId, billingLoading, setBillingLoading, loading, callback}) {
    const [paymentOption, setPaymentOption] = useState(PAYMENT_OPTION.FULL_PAYMENT);
    const [billing, setBilling] = useState({});
    const [grandTotal, setGrandTotal] = useState(0);
    const defaultValues = {
        paymentMethod: '',
        amount: 0,
        sessionContractId,
    }
    const {control, handleSubmit, formState: {errors}, watch, reset} = useForm({
        mode: "onChange",
        defaultValues
    })
    const paymentMethod = watch('paymentMethod')

    const initializeForm = (data) => {
        const _data = {}
        for (const key of Object.keys(defaultValues)) {
            _data[key] = ['string', 'number'].includes(typeof data[key]) ? (data[key] || '') : data[key]
        }
        reset(_data)
    }

    useEffect(() => {
        setBillingLoading(true)
        BillingTotal({orderType: ORDER_TYPE.PRIVATE_COACH, customerId, sessionContractId}).then((e) => {
            setBillingLoading(false)
            setGrandTotal(e.total)
            setBilling(e)
        }).catch(() => {
            setBillingLoading(false)
        })

        if(!isEmpty(sessionContractId) && !isEmpty(customerId)){
            initializeForm({customerId, sessionContractId})
        }

    }, [sessionContractId, customerId]);

    const onSubmit = async (data) => {
        const _data = {}
        for (const key of Object.keys(defaultValues)) {
            switch (key) {
                case 'id':
                    if(!data[key]) continue
                    break
                case 'amount':
                    data[key] = paymentOption === PAYMENT_OPTION.FULL_PAYMENT ? parseFloat(billing.total) : parseFloat(data[key])
                    break
                case 'paymentMethod':
                    data[key] = {
                        name: '',
                        paymentScheme: data[key]
                    }
                    break
            }
            _data[key] = data[key]
        }
        callback(_data)
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Box sx={{ width: 400 }}>
                {billingLoading ?
                    <Box sx={{textAlign: 'center'}}>
                        <CircularProgress/>
                    </Box> :
                    <TableContainer>
                        {
                            !isEmpty(billing) ?
                                <Table>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell sx={{color:'primary.main'}}>Service</TableCell>
                                            <TableCell sx={{color:'primary.main'}}>Unit Price</TableCell>
                                            <TableCell sx={{color:'primary.main'}}>Qty</TableCell>
                                            <TableCell sx={{color:'primary.main'}}>Line Total</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {
                                            billing.items.map((e) => {
                                                return (
                                                    <TableRow key={Math.random()}>
                                                        <TableCell>{e.name}</TableCell>
                                                        <TableCell>{billing.currency+e.price}</TableCell>
                                                        <TableCell>{e.qty}</TableCell>
                                                        <TableCell>{billing.currency+e.total}</TableCell>
                                                    </TableRow>
                                                )
                                            })
                                        }
                                        <TableRow>
                                            <TableCell colSpan={3} sx={{ fontWeight: 'bold' }}>Subtotal</TableCell>
                                            <TableCell sx={{ fontWeight: 'bold' }}>{billing.currency+billing.subtotal}</TableCell>
                                        </TableRow>
                                        {
                                            billing.discount ?
                                                <TableRow>
                                                    <TableCell colSpan={3}>
                                                        Discount{" "}
                                                        {billing.discount.discountType === DISCOUNT_TYPE.PERCENTAGE
                                                            ? `${billing.discount.percentage}%${billing.discount.isCapped ? " - Capped" : ""}`
                                                            : ""}
                                                    </TableCell>
                                                    <TableCell>{billing.currency+billing.discount.discountAmount}</TableCell>
                                                </TableRow>
                                                :<></>
                                        }
                                        {
                                            billing.tax.amount ?
                                                <TableRow>
                                                    <TableCell colSpan={3}>{billing.tax.name} ({billing.tax.rate}%)</TableCell>
                                                    <TableCell>{billing.currency+billing.tax.amount}</TableCell>
                                                </TableRow>
                                                :<></>
                                        }
                                        <TableRow>
                                            <TableCell colSpan={3} sx={{ fontWeight: 'bold' }}>Grand Total</TableCell>
                                            <TableCell sx={{ fontWeight: 'bold' }}>{billing.currency+billing.invoiceAmount}</TableCell>
                                        </TableRow>
                                        {
                                            billing.amountPaid ?
                                                <>
                                                    <TableRow>
                                                        <TableCell colSpan={3}>Total Paid</TableCell>
                                                        <TableCell>{billing.currency+billing.amountPaid}</TableCell>
                                                    </TableRow>
                                                    <TableRow>
                                                        <TableCell colSpan={3} sx={{ fontWeight: 'bold' }}>Dues Total</TableCell>
                                                        <TableCell>{billing.currency+billing.total}</TableCell>
                                                    </TableRow>
                                                </>
                                                :<></>
                                        }
                                    </TableBody>
                                    <TableFooter>
                                        <TableRow>
                                            <TableCell colSpan={4}>
                                                <Controller name="paymentMethod" control={control}
                                                    rules={{
                                                        required: {
                                                            value: "required",
                                                            message: "Payment method is required"
                                                        },
                                                    }}
                                                    render={({ field, fieldState: { error } }) => (
                                                        <FormControl variant={'standard'} fullWidth={true} error={!!error}>
                                                            <InputLabel>Payment method</InputLabel>
                                                            <Select label="Payment method" {...field} value={field.value || ''} error={!!error}>
                                                                { Object.keys(PAYMENT_METHOD).map((key:string) => {
                                                                    return (<MenuItem value={key} key={key}>{PAYMENT_METHOD[key]}</MenuItem>)
                                                                }) }
                                                            </Select>
                                                            {error && <FormHelperText sx={{ml:0}}>{error.message}</FormHelperText>}
                                                        </FormControl>
                                                    )}
                                                />
                                            </TableCell>
                                        </TableRow>
                                        {/*<TableRow>*/}
                                        {/*    <TableCell colSpan={4}>*/}
                                        {/*        <FormControl>*/}
                                        {/*            <FormLabel>Payment Option</FormLabel>*/}
                                        {/*            <RadioGroup row value={paymentOption} onChange={(event) => setPaymentOption(event.target.value)}>*/}
                                        {/*                <FormControlLabel value={PAYMENT_OPTION.FULL_PAYMENT} control={<Radio checked={paymentOption === PAYMENT_OPTION.FULL_PAYMENT}/>} label="Full Payment" />*/}
                                        {/*                <FormControlLabel value={PAYMENT_OPTION.CUSTOM_AMOUNT} control={<Radio checked={paymentOption === PAYMENT_OPTION.CUSTOM_AMOUNT}/>} label="Custom Amount" />*/}
                                        {/*            </RadioGroup>*/}
                                        {/*        </FormControl>*/}
                                        {/*    </TableCell>*/}
                                        {/*</TableRow>*/}
                                        {
                                            paymentOption === PAYMENT_OPTION.CUSTOM_AMOUNT ?
                                                <TableRow>
                                                    <TableCell colSpan={4}>
                                                        <Controller name="amount" control={control}
                                                            rules={{
                                                                validate: (value) => {
                                                                    if (paymentOption === PAYMENT_OPTION.CUSTOM_AMOUNT && isEmpty(value)) {
                                                                        return "Amount is required";
                                                                    }
                                                                    if (paymentOption === PAYMENT_OPTION.CUSTOM_AMOUNT && !isEmpty(value) && value>grandTotal) {
                                                                        return "Amount exceeds grand total";
                                                                    }
                                                                    return true;
                                                                }
                                                            }}
                                                            render={({ field, fieldState: { error } }) => (
                                                                <FormInput fullWidth={true} error={error} field={field} value={field.value || ''} label={'Amount'} onInput={decimalOnly}/>
                                                            )}
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            :<></>
                                        }
                                        <TableRow>
                                            <TableCell colSpan={4}>
                                                <LoadingButton variant="contained" type="submit" fullWidth={true} loading={loading} disabled={loading || !paymentMethod}>PAY NOW</LoadingButton>
                                            </TableCell>
                                        </TableRow>
                                    </TableFooter>
                                </Table>
                                :<></>
                        }
                    </TableContainer>
                }
            </Box>
        </form>
    )
}

export default ContractInvoice