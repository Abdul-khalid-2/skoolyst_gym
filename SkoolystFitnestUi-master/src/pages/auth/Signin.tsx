import {useState, useContext} from 'react'
import {useNavigate} from "react-router";
import {Box, Alert, Typography, Button, Collapse, Paper, Chip, Stack} from '@mui/material';
import {InputLabel, Input} from '@mui/material';
import {Visibility, VisibilityOff, ExpandMore, ExpandLess, VpnKey} from '@mui/icons-material';
import {TextField, InputAdornment, IconButton} from '@mui/material';
import LoadingButton from '@mui/lab/LoadingButton';
import {NavLink} from "react-router-dom"
import {useForm, Controller} from "react-hook-form"
import {AdminContext} from '../../hooks/AdminContext';
import {AdminLogin, UserPermissions} from "../../services/auth/auth.service";
import {ROUTES, SUBSCRIPTION_STATUS} from "../../utils/constants";
import * as React from "react";

// remove this later on production code --start--
const DEV_CREDENTIALS = [
    {role: 'Super Admin', email: 'support@skoolystfitnest.com'},
    {role: 'Brand Admin', email: 'brand@admin.xyz'},
    {role: 'Brand Admin 2', email: 'brand2@admin.xyz'},
    {role: 'Gym Admin', email: 'gym@admin.xyz'},
    {role: 'Gym Admin 2', email: 'gym2@admin.xyz'},
    {role: 'Instructor', email: 'victorlake@skoolystfitnest.app'},
    {role: 'Instructor 2', email: 'carljohnson@skoolystfitnest.app'},
];
const DEV_PASSWORD = 'qwerty';
// remove this later on production code --end--
function Signin() {
    const adminContext: any = useContext(AdminContext)
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    // remove this later on production code --start--
    const [showCredentials, setShowCredentials] = useState(false);
    // remove this later on production code --end--

    const handleTogglePasswordVisibility = () => {
        setShowPassword((prev) => !prev);
    };

    // remove this later on production code --start-- const {control, handleSubmit} = useForm({
    const {control, handleSubmit, setValue} = useForm({
        mode: "onChange",
        defaultValues: {
            email: '',
            password: '',
        }
    })

    // remove this later on production code --start--
    const fillCredentials = (email: string) => {
        setValue('email', email, {shouldValidate: true});
        setValue('password', DEV_PASSWORD, {shouldValidate: true});
    };
    // remove this later on production code --end--

    const onSubmit = async (data) => {
        setLoading(true)
        await AdminLogin(data).then((data) => {
            if (data.status) {
                adminContext.setAdmin(data.admin)
                adminContext.setToken(data.token)
                UserPermissions().then((response) => {
                    setLoading(false)
                    adminContext.setPermissions(response.data)
                    if (response.status) {
                        if(response.data.admin.subscriptionStatus === SUBSCRIPTION_STATUS.EXPIRED){
                            navigate(ROUTES.SUBSCRIPTION.BILLING)
                        }else{
                            navigate(ROUTES.DASHBOARD)
                        }
                    } else {
                        setErrorMessage('Permission denied!')
                    }
                }).catch((error) => {
                    setLoading(false)
                    setErrorMessage(error.response.data.message)
                })
            } else {
                setErrorMessage(data.message)
                setLoading(false)
            }
        }).catch((error) => {
            setLoading(false)
            setErrorMessage(error.response.data.message)
        })
    };

    return (
        <Box>
            {
                errorMessage ? <Alert severity="error" sx={{mb: 3}}>{errorMessage}</Alert> : <></>
            }
            <Typography variant="h6" sx={{mb: 3, fw: 500}}>Welcome</Typography>
            <form onSubmit={handleSubmit(onSubmit)}>
                <Controller name="email" control={control}
                    rules={{
                        required: {
                            value: "required",
                            message: "Email is required"
                        },
                        maxLength: {
                            value: 100,
                            message: "Email must not be exceed 100 characters"
                        },
                    }}
                    render={({field, fieldState: {error}}) => (
                        <TextField {...field} error={!!error} variant="standard" label="Email" fullWidth sx={{mb: 2}} helperText={error ? error.message : ''}>
                            <InputLabel>Email address</InputLabel>
                            <Input fullWidth={true}/>
                        </TextField>
                    )}
                />
                <Controller name="password" control={control}
                    rules={{
                        required: {
                            value: "required",
                            message: "Password is required"
                        },
                        maxLength: {
                            value: 64,
                            message: "Password must not be exceed 64 characters"
                        },
                    }}
                    render={({field, fieldState: {error}}) => (
                        <TextField variant="standard" {...field} error={!!error}
                             type={showPassword ? 'text' : 'password'} label="Password" sx={{mb: 3}}
                             fullWidth helperText={error ? error.message : ''}
                             InputProps={{
                                 endAdornment: (
                                     <InputAdornment position="end">
                                         <IconButton
                                             onClick={handleTogglePasswordVisibility}
                                             edge="end">
                                             {showPassword ? <VisibilityOff/> : <Visibility/>}
                                         </IconButton>
                                     </InputAdornment>
                                 ),
                             }}
                        />
                    )}
                />
                <Box sx={{mb: 3}}>
                    <Button size="small" component={NavLink} to={ROUTES.AUTH.FORGOT_PASSWORD}>Forgot password</Button>
                </Box>
                <Box sx={{textAlign: 'right'}}>
                    <LoadingButton variant="contained" type="submit" loading={loading}>Sign in</LoadingButton>
                </Box>
            </form>

            {/* // remove this later on production code --start-- */}
            <Box sx={{mt: 3}}>
                <Button
                    size="small"
                    fullWidth
                    variant="outlined"
                    startIcon={<VpnKey fontSize="small" />}
                    endIcon={showCredentials ? <ExpandLess /> : <ExpandMore />}
                    onClick={() => setShowCredentials((prev) => !prev)}
                >
                    {showCredentials ? 'Hide Login Credentials' : 'Show Login Credentials'}
                </Button>
                <Collapse in={showCredentials} timeout="auto" unmountOnExit>
                    <Paper variant="outlined" sx={{mt: 1, p: 1.5}}>
                        <Typography variant="caption" color="text.secondary">
                            Click any row to auto-fill. Password for all: <b>{DEV_PASSWORD}</b>
                        </Typography>
                        <Stack spacing={1} sx={{mt: 1}}>
                            {DEV_CREDENTIALS.map((cred) => (
                                <Box
                                    key={cred.email}
                                    onClick={() => fillCredentials(cred.email)}
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: 1,
                                        p: 1,
                                        borderRadius: 1,
                                        cursor: 'pointer',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        '&:hover': {bgcolor: 'action.hover', borderColor: 'primary.main'},
                                    }}
                                >
                                    <Chip label={cred.role} size="small" color="primary" variant="outlined" />
                                    <Typography variant="body2" sx={{fontFamily: 'monospace'}}>
                                        {cred.email}
                                    </Typography>
                                </Box>
                            ))}
                        </Stack>
                    </Paper>
                </Collapse>
            </Box>
            {/* // remove this later on production code --end-- */}
        </Box>
    )
}

export default Signin
