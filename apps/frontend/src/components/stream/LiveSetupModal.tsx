import React, { useState, useEffect } from 'react';
import {
    Alert,
    Avatar,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    TextField,
    Tooltip,
    Typography,
    Box,
    Stack,
    Checkbox,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    CircularProgress,
    InputAdornment,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import LiveTvIcon from '@mui/icons-material/LiveTv';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import apiClient from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const DEFAULT_STREAM_TITLE = 'Phiên Livestream chốt đơn hôm nay';

export interface ProductItem {
    id: string;
    sku: string;
    name: string;
    price: number;
    stock: number;
    imageUrl?: string | null;
}

export interface LiveSetupData {
    title: string;
    description: string;
    productIds: string[];
}

interface LiveSetupModalProps {
    open: boolean;
    loading: boolean;
    initialTitle?: string;
    error?: string;
    onClose: () => void;
    onStartLive: (data: LiveSetupData) => void;
}

export const LiveSetupModal: React.FC<LiveSetupModalProps> = ({
    open,
    loading,
    initialTitle,
    error,
    onClose,
    onStartLive,
}) => {
    const { user } = useAuth();
    const [title, setTitle] = useState(DEFAULT_STREAM_TITLE);
    const [description, setDescription] = useState('');
    const [products, setProducts] = useState<ProductItem[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [search, setSearch] = useState('');
    const [fetching, setFetching] = useState(false);

    useEffect(() => {
        if (!open) return;
        setTitle(initialTitle?.trim() || DEFAULT_STREAM_TITLE);
        setSearch('');
    }, [open, initialTitle]);

    useEffect(() => {
        if (!open) return;
        let isMounted = true;
        setFetching(true);
        apiClient
            .get<ProductItem[]>('/products', {
                params: user?.id ? { sellerId: user.id } : undefined,
            })
            .then((res) => {
                if (isMounted) {
                    const list = res.data || [];
                    setProducts(list);
                    setSelectedIds(list.filter((p) => p.stock > 0).map((p) => p.id));
                }
            })
            .catch(() => {
                if (isMounted) {
                    setProducts([]);
                    setSelectedIds([]);
                }
            })
            .finally(() => {
                if (isMounted) setFetching(false);
            });

        return () => {
            isMounted = false;
        };
    }, [open, user?.id]);

    const inStockProducts = products.filter((p) => p.stock > 0);
    const allInStockSelected =
        inStockProducts.length > 0 && selectedIds.length === inStockProducts.length;
    const someInStockSelected =
        selectedIds.length > 0 && selectedIds.length < inStockProducts.length;

    const filteredProducts = products.filter(
        (p) =>
            p.sku.toLowerCase().includes(search.toLowerCase()) ||
            p.name.toLowerCase().includes(search.toLowerCase()),
    );

    const handleToggleAll = () => {
        if (allInStockSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(inStockProducts.map((p) => p.id));
        }
    };

    const handleToggleOne = (product: ProductItem) => {
        if (product.stock <= 0) return;
        setSelectedIds((prev) =>
            prev.includes(product.id)
                ? prev.filter((item) => item !== product.id)
                : [...prev, product.id],
        );
    };

    const handleSubmit = () => {
        if (!title.trim()) return;
        onStartLive({
            title: title.trim(),
            description: description.trim(),
            productIds: selectedIds,
        });
    };

    return (
        <Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LiveTvIcon color="error" />
                <Typography component="div" variant="h6" sx={{ fontWeight: 700 }}>
                    Thiết lập phiên Livestream
                </Typography>
            </DialogTitle>

            <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {error && (
                    <Alert severity="error" sx={{ borderRadius: 2 }}>
                        {error}
                    </Alert>
                )}

                <TextField
                    label="Tiêu đề phiên Live"
                    required
                    fullWidth
                    value={title}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value)}
                    placeholder="VD: Xả kho đồ vintage siêu độc bản - Đồng giá 99k"
                />

                <TextField
                    label="Mô tả / Thông báo phiên Live (Tùy chọn)"
                    fullWidth
                    multiline
                    rows={2}
                    value={description}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDescription(e.target.value)}
                    placeholder="VD: Khách chốt đơn gõ đúng cú pháp mã SP. Chốt thành công kiểm tra Inbox để nhận VietQR!"
                />

                <Box sx={{ mt: 1 }}>
                    <Stack
                        direction="row"
                        sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}
                    >
                        <Typography component="div" variant="subtitle1" sx={{ fontWeight: 700 }}>
                            Sản phẩm mở bán trong phiên live ({selectedIds.length}/{inStockProducts.length} còn hàng)
                        </Typography>
                        <Button
                            size="small"
                            onClick={handleToggleAll}
                            disabled={fetching || inStockProducts.length === 0}
                        >
                            {allInStockSelected ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                        </Button>
                    </Stack>

                    {!fetching && selectedIds.length === 0 && (
                        <Alert severity="warning" sx={{ mb: 1.5, borderRadius: 2 }}>
                            Bạn chưa chọn sản phẩm nào. Hệ thống sẽ không thể tự động khớp mã SKU để chốt đơn nếu không có sản phẩm còn hàng được chọn.
                        </Alert>
                    )}

                    <TextField
                        size="small"
                        fullWidth
                        placeholder="Tìm kiếm sản phẩm theo tên hoặc mã SKU..."
                        value={search}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small" />
                                    </InputAdornment>
                                ),
                            },
                        }}
                        sx={{ mb: 1.5 }}
                    />

                    {fetching ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                            <CircularProgress size={32} />
                        </Box>
                    ) : (
                        <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 280 }}>
                            <Table size="small" stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell padding="checkbox">
                                            <Checkbox
                                                checked={allInStockSelected}
                                                indeterminate={someInStockSelected}
                                                disabled={inStockProducts.length === 0}
                                                onChange={handleToggleAll}
                                            />
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Mã SKU</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Tên sản phẩm</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 700 }}>Giá bán</TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 700 }}>Tồn kho</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {filteredProducts.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                                                {products.length === 0 ? 'Bạn chưa có sản phẩm nào trong kho.' : 'Không tìm thấy sản phẩm phù hợp.'}
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        filteredProducts.map((p) => {
                                            const isOutOfStock = p.stock <= 0;
                                            const isSelected = !isOutOfStock && selectedIds.includes(p.id);
                                            return (
                                                <TableRow
                                                    key={p.id}
                                                    hover={!isOutOfStock}
                                                    onClick={() => handleToggleOne(p)}
                                                    sx={{
                                                        cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                                                        opacity: isOutOfStock ? 0.58 : 1,
                                                    }}
                                                >
                                                    <TableCell padding="checkbox">
                                                        <Checkbox checked={isSelected} disabled={isOutOfStock} />
                                                    </TableCell>
                                                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                                        <Chip label={p.sku} size="small" color="primary" variant="outlined" sx={{ fontWeight: 700 }} />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                                                            <Avatar
                                                                variant="rounded"
                                                                src={p.imageUrl || undefined}
                                                                alt={p.name}
                                                                sx={{
                                                                    width: 36,
                                                                    height: 36,
                                                                    borderRadius: 1.5,
                                                                    bgcolor: 'action.hover',
                                                                    color: 'text.secondary',
                                                                    flexShrink: 0,
                                                                }}
                                                            >
                                                                <Inventory2OutlinedIcon sx={{ fontSize: 18 }} />
                                                            </Avatar>
                                                            <Tooltip title={p.name} placement="top-start">
                                                                <Typography
                                                                    component="div"
                                                                    variant="body2"
                                                                    noWrap
                                                                    sx={{ maxWidth: 240, fontWeight: 600 }}
                                                                >
                                                                    {p.name}
                                                                </Typography>
                                                            </Tooltip>
                                                        </Stack>
                                                    </TableCell>
                                                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                        <Typography
                                                            component="div"
                                                            variant="body2"
                                                            sx={{ fontWeight: 700, color: 'error.main', fontVariantNumeric: 'tabular-nums' }}
                                                        >
                                                            {p.price.toLocaleString('vi-VN')} ₫
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                        {isOutOfStock ? (
                                                            <Chip
                                                                label="Hết hàng"
                                                                size="small"
                                                                color="error"
                                                                variant="outlined"
                                                                sx={{ fontSize: '0.75rem', height: 22, fontWeight: 700 }}
                                                            />
                                                        ) : (
                                                            <Chip
                                                                label={p.stock <= 3 ? `Sắp hết (${p.stock})` : `${p.stock} cái`}
                                                                size="small"
                                                                color={p.stock <= 3 ? 'warning' : 'success'}
                                                                variant="outlined"
                                                                sx={{ fontSize: '0.75rem', height: 22, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
                                                            />
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button onClick={onClose} disabled={loading} color="inherit">
                    Hủy
                </Button>
                <Button
                    variant="contained"
                    color="error"
                    startIcon={<LiveTvIcon />}
                    onClick={handleSubmit}
                    disabled={loading || !title.trim()}
                    sx={{ px: 3, fontWeight: 700 }}
                >
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Bắt đầu phát Live'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
