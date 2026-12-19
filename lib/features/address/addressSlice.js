
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import axios from 'axios'


export const fetchAddress = createAsyncThunk("address/fetchAddress",
    async (_, thunkAPI) => {
        try {
            const {data} = await axios.get("/api/address")
            return data ? data.addresses : []
        } catch (error) {
            return thunkAPI.rejectWithValue(error.response.data )
        }
    }
)

const addressSlice = createSlice({
    name: 'address',
    initialState: {
        list: [],
    },
    reducers: {
        addAddress: (state, action) => {
            if (action.payload) {
                if (action.payload.isDefault) {
                    state.list.forEach(a => { a.isDefault = false });
                }
                state.list.unshift(action.payload);
            }
        },
        updateAddress: (state, action) => {
            const updated = action.payload;
            if (!updated?.id) return;
            const index = state.list.findIndex(a => a.id === updated.id);
            if (index !== -1) {
                if (updated.isDefault) {
                    state.list.forEach(a => { a.isDefault = false });
                }
                state.list[index] = updated;
            }
        },
    },
    extraReducers: (builder) => {
        builder.addCase(fetchAddress.fulfilled, (state, action) => {
            state.list = action.payload
        })
    }
})

export const { addAddress, updateAddress } = addressSlice.actions

export default addressSlice.reducer