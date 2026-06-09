import {Navigate} from "react-router-dom";
import { AppProvider } from '@toolpad/core/AppProvider';
import { GetToken } from '../services/auth/auth.service'
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import {Box, Typography} from "@mui/material";
import crmLogo from "../assets/skoolystfitnest.svg";
import companyLogo from "../assets/company-logo.svg";

function AuthLayout({children}) {
    return (
        <AppProvider>
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw', justifyContent: 'center', alignItems: 'center', background: 'linear-gradient(142deg, rgba(243,242,247,1) 0%, rgba(214,232,246,1) 72%)' }}>
                <Box>
                    <Box sx={{backgroundColor: '#fff', padding: 4, width: '440px', position: 'relative', boxShadow: 'rgba(0, 0, 0, 0.2) 0px 2px 6px'}}>
                        <Box sx={{display: 'flex', justifyContent: 'center', mb:2}}>
                            <img src={crmLogo} width={160}/>
                        </Box>
                        {children}
                    </Box>
                    <Box sx={{textAlign: 'center'}}>
                        <Typography variant="subtitle2" textAlign={'center'} sx={{mt: 3, mb:0.5,fontSize: 12}}>POWERED BY</Typography>
                        <Box sx={{display: 'flex', justifyContent: 'center'}}>
                            <img src={companyLogo} width={150}/>
                        </Box>
                    </Box>
                </Box>
            </Box>
        </AppProvider>
    )
}

const AuthLayoutRoute = ({isAuth, component: Component}) => {
    isAuth = Boolean(GetToken());
    return(
        <>
            { isAuth ?
                <Navigate to="/dashboard" /> :
                <AuthLayout>
                    <Component />
                </AuthLayout>
            }
        </>
    )
}

export default AuthLayoutRoute
