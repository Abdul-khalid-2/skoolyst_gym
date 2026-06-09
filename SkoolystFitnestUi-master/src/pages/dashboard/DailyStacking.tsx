import dayjs from "dayjs";
import {useMemo} from "react";
import {ORDER_TYPE, ORDER_TYPE_NAME} from "../../utils/constants";
import {BarChart} from "@mui/x-charts/BarChart";

function DailyStacking({payments, height}) {
    return (
        <BarChart
            height={height}
            margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
            xAxis={[
                {
                    data: [...new Set(payments.map(p => dayjs(p.createdAt).format('YYYY-MM-DD')))].sort(),
                    scaleType: "band",
                    valueFormatter: (dateStr) => dayjs(dateStr).format("MMM DD"),
                },
            ]}
            yAxis={[{
                scaleType: 'linear',
                valueFormatter: (value) => {
                    let val = ''
                    if (Number(value) <= 9999) {
                        val = value.toFixed(0).toString()
                    } else {
                        val = `${(Number(value) / 1000).toFixed(0)}k`
                    }
                    return val
                }
            }]}
            series={
                useMemo(() => {
                    const grouped = new Map();
                    const orderTypes = [
                        ORDER_TYPE.MEMBERSHIP,
                        ORDER_TYPE.PRIVATE_COACH,
                        ORDER_TYPE.GYM_CLASS
                    ];

                    for (const payment of payments) {
                        const date = dayjs(payment.createdAt).format("YYYY-MM-DD");
                        const type = payment.orderType;
                        if (!grouped.has(date)) grouped.set(date, {});
                        grouped.get(date)[type] = (grouped.get(date)[type] || 0) + payment.amount;
                    }

                    const sortedDates = [...grouped.keys()].sort();
                    return orderTypes.map((type) => ({
                        label: ORDER_TYPE_NAME[type],
                        stack: "total",
                        data: sortedDates.map(date => grouped.get(date)?.[type] || 0),
                    }));
                }, [payments])
            }
            tooltip={{
                axis: 'x',
                trigger: 'item',
                formatter: ({ dataIndex }) => {
                    const date = [...new Set(payments.map(p => dayjs(p.createdAt).format('YYYY-MM-DD')))].sort()[dataIndex];
                    return dayjs(date).format("MMM DD, YYYY");
                },

            }}
        />
    )
}
export default DailyStacking