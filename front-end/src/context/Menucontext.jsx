import { createContext, useEffect, useState } from "react";
import axios from "axios";
import { useNotification } from "./NotificationContext";
import { Url_backend } from "../App";

export const MenuContext = createContext()

/* The last menu we loaded is kept in the browser so a returning visitor sees
   it at once; the fresh list from the server then replaces it. */
const CACHE_KEY = 'eb_menu';

const readCache = () => {
    try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
        return Array.isArray(cached) ? cached : [];
    } catch {
        return [];
    }
};

const MenuContextProvider=({children})=>{
    const [products,setproduct] = useState(readCache)
    const [loading,setLoading] = useState(true)
    const notify = useNotification()

    const getProductdata = async () => {
    try {
        const response = await axios.get(`${Url_backend}/api/product/list`);
        if (!Array.isArray(response.data)) return;

        setproduct(response.data);
        try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(response.data));
        } catch {
            // storage full or unavailable — the menu still works without it
        }
    } catch (error) {
        notify.error(
            error.response?.data?.message || "Error fetching product data"
        );
    } finally {
        setLoading(false);
    }
}

    useEffect(()=>{
        getProductdata();
    },[])

    return(
         <MenuContext.Provider value={{products, loading}}>
            {children}
         </MenuContext.Provider>
    )
}

export default MenuContextProvider;
