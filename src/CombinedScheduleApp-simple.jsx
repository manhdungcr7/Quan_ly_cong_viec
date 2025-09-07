import React from 'react';

// Simple fetch wrapper that falls back to localStorage
const dataAPI = {
    fetchData: async () => {
        // Try localStorage first for offline operation
        try {
            const teachingData = JSON.parse(localStorage.getItem('teachingSchedules') || '[]');
            const workData = JSON.parse(localStorage.getItem('workSchedules') || '[]');
            return { teachingData, workData };
        } catch (error) {
            console.error('Error fetching from localStorage:', error);
            return { teachingData: [], workData: [] };
        }
    }
};

// API endpoints (not used in offline mode but kept for future)
const API_BASE = '/api';
const API_ENDPOINTS = {
    teaching: `${API_BASE}/lich-giang`,
    work: `${API_BASE}/lich-cong-tac`
};

// Utility functions
const formatDate = (dateStr) => {
    try {
        return new Date(dateStr).toLocaleDateString('vi-VN', {
            weekday: 'short',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    } catch {
        return dateStr;
    }
};

const formatTime = (timeStr) => {
    return timeStr ? String(timeStr).replace(/(\d{1,2}):(\d{2})/g, '$1:$2') : '';
};

const getDateRange = (filter, baseDate = new Date()) => {
    const start = new Date(baseDate);
    const end = new Date(baseDate);
    
    switch (filter) {
        case 'today':
            start.setHours(0, 0, 0, 0);
            end.setHours(23, 59, 59, 999);
            break;
        case 'week':
            const dayOfWeek = start.getDay();
            const daysDiff = start.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
            start.setDate(daysDiff);
            start.setHours(0, 0, 0, 0);
            end.setDate(start.getDate() + 6);
            end.setHours(23, 59, 59, 999);
            break;
        case 'month':
            start.setDate(1);
            start.setHours(0, 0, 0, 0);
            end.setMonth(start.getMonth() + 1);
            end.setDate(0);
            end.setHours(23, 59, 59, 999);
            break;
        default:
            return null;
    }
    
    return { start, end };
};

// Components
const LoadingSpinner = () => (
    <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Đang tải dữ liệu...</span>
    </div>
);

const ErrorAlert = ({ message, onRetry }) => (
    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <div className="flex items-center">
            <svg className="w-5 h-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span className="text-red-800 font-medium">Lỗi tải dữ liệu</span>
        </div>
        <p className="text-red-700 mt-2">{message}</p>
        {onRetry && (
            <button
                onClick={onRetry}
                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
            >
                Thử lại
            </button>
        )}
    </div>
);

const DataTable = ({ data, isLoading }) => {
    if (isLoading) {
        return <LoadingSpinner />;
    }
    
    if (!data.length) {
        return (
            <div className="text-center py-12 text-gray-500">
                <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a1 1 0 011-1h6a1 1 0 011 1v4m-6 0h6m-6 0a1 1 0 00-1 1v8a1 1 0 001 1h6a1 1 0 001-1V8a1 1 0 00-1-1" />
                </svg>
                <p className="text-lg font-medium">Không có dữ liệu</p>
                <p className="text-sm text-gray-400 mt-1">Thử thay đổi bộ lọc hoặc tìm kiếm</p>
            </div>
        );
    }
    
    return (
        <div className="overflow-x-auto bg-white rounded-lg border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ngày</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Thời gian</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tên công việc / Môn học</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Địa điểm</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Người phụ trách</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nguồn</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {data.map((item, index) => (
                        <tr key={item.id || index} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatDate(item.date)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {formatTime(item.time)}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                                <div className="font-medium">{item.title}</div>
                                {item.subtitle && (
                                    <div className="text-gray-500 text-xs">{item.subtitle}</div>
                                )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {item.location || '—'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {item.responsible || '—'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                    item.source === 'teaching' 
                                        ? 'bg-blue-100 text-blue-800' 
                                        : 'bg-green-100 text-green-800'
                                }`}>
                                    {item.source === 'teaching' ? 'Lịch giảng' : 'Lịch công tác khác'}
                                </span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

const Pagination = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;
    
    const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
        .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 2);
    
    return (
        <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6">
            <div className="flex justify-between items-center w-full">
                <div className="text-sm text-gray-700">
                    Trang <span className="font-medium">{currentPage}</span> / <span className="font-medium">{totalPages}</span>
                </div>
                <div className="flex space-x-2">
                    <button
                        onClick={() => onPageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Trước
                    </button>
                    {pages.map((page, index) => (
                        <React.Fragment key={page}>
                            {index > 0 && pages[index - 1] !== page - 1 && (
                                <span className="px-3 py-2 text-sm text-gray-500">...</span>
                            )}
                            <button
                                onClick={() => onPageChange(page)}
                                className={`px-3 py-2 text-sm font-medium rounded-md ${
                                    page === currentPage
                                        ? 'bg-blue-600 text-white'
                                        : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                {page}
                            </button>
                        </React.Fragment>
                    ))}
                    <button
                        onClick={() => onPageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Sau
                    </button>
                </div>
            </div>
        </div>
    );
};

// Main Component (Class-based to avoid hook issues in shim runtime)
class CombinedScheduleApp extends React.Component {
    constructor(props){
        super(props);
        this.state = {
            teachingData: [],
            workData: [],
            isLoading: true,
            error: null,
            dateFilter: 'week',
            searchTerm: '',
            currentPage: 1,
            itemsPerPage: 20
        };
    }

    componentDidMount(){
        this.loadData();
    }

    componentDidUpdate(prevProps, prevState){
        if (prevState.dateFilter !== this.state.dateFilter || prevState.searchTerm !== this.state.searchTerm){
            // Reset page when filters change
            if (this.state.currentPage !== 1) this.setState({ currentPage: 1 });
        }
    }

    transformTeachingData(data){
        return data.map(item => ({
            id: item.id || `teaching_${Date.now()}_${Math.random()}`,
            date: item.ngayThu || item.date || item.ngay,
            time: item.thoiGian || item.time || item.gio,
            title: item.monHoc || item.subject || item.title,
            subtitle: item.lop || item.class,
            location: item.phong || item.location || item.phongHoc,
            responsible: item.giangVien || item.lecturer || item.teacher,
            source: 'teaching',
            originalData: item
        }));
    }

    transformWorkData(data){
        return data.map(item => ({
            id: item.id || `work_${Date.now()}_${Math.random()}`,
            date: item.ngayThu || item.date || item.ngay,
            time: item.thoiGian || item.time,
            title: item.noiDung || item.title || item.content,
            subtitle: item.loai || item.type,
            location: item.diaDiem || item.location,
            responsible: item.chuTri || item.chair || item.nguoiThucHien,
            source: 'work',
            originalData: item
        }));
    }

    async loadData(){
        this.setState({ isLoading: true, error: null });
        try {
            await new Promise(r=>setTimeout(r, 200)); // slight delay
            const { teachingData: rawTeaching, workData: rawWork } = await dataAPI.fetchData();
            this.setState({
                teachingData: this.transformTeachingData(rawTeaching),
                workData: this.transformWorkData(rawWork),
                isLoading: false
            });
        } catch (e){
            console.error('Error fetching data:', e);
            this.setState({ error: 'Không thể tải dữ liệu. Vui lòng thử lại sau.', isLoading: false });
        }
    }

    getFilteredData(){
        const { teachingData, workData, dateFilter, searchTerm } = this.state;
        const combined = [...teachingData, ...workData];
        let filtered = combined;
        if (dateFilter !== 'all'){
            const range = getDateRange(dateFilter);
            if (range){
                filtered = filtered.filter(it => {
                    const d = new Date(it.date);
                    return d >= range.start && d <= range.end;
                });
            }
        }
        if (searchTerm.trim()){
            const q = searchTerm.toLowerCase().trim();
            filtered = filtered.filter(it => (
                (it.title||'').toLowerCase().includes(q) ||
                (it.subtitle||'').toLowerCase().includes(q) ||
                (it.location||'').toLowerCase().includes(q) ||
                (it.responsible||'').toLowerCase().includes(q)
            ));
        }
        filtered.sort((a,b)=>{
            const da = new Date(a.date), db = new Date(b.date);
            if (da.getTime() !== db.getTime()) return da - db;
            return (a.time||'').localeCompare(b.time||'');
        });
        return filtered;
    }

    render(){
        const { isLoading, error, dateFilter, searchTerm, currentPage, itemsPerPage, teachingData, workData } = this.state;
        const filteredData = this.getFilteredData();
        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginated = filteredData.slice(startIndex, startIndex + itemsPerPage);
        const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;

        return (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Lịch tổng</h1>
                    <p className="text-gray-600">Tổng hợp lịch giảng và lịch công tác khác</p>
                </div>
                <div className="mb-6 bg-white p-4 rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Lọc theo thời gian</label>
                            <select value={dateFilter} onChange={e=>this.setState({ dateFilter: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                                <option value="today">Hôm nay</option>
                                <option value="week">Tuần này</option>
                                <option value="month">Tháng này</option>
                                <option value="all">Tất cả</option>
                            </select>
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Tìm kiếm</label>
                            <div className="relative">
                                <input type="text" value={searchTerm} onChange={e=>this.setState({ searchTerm: e.target.value })} placeholder="Tìm kiếm theo tên công việc, môn học, địa điểm..." className="w-full px-3 py-2 pl-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
                                <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-4 text-sm text-gray-600">
                        <span>Tổng cộng: <strong>{filteredData.length}</strong> mục</span>
                        <span>Lịch giảng: <strong>{teachingData.length}</strong></span>
                        <span>Lịch công tác: <strong>{workData.length}</strong></span>
                    </div>
                </div>
                {error && <ErrorAlert message={error} onRetry={()=>this.loadData()} />}
                <DataTable data={paginated} isLoading={isLoading} />
                {!isLoading && !error && (
                    <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={(p)=>this.setState({ currentPage: p })} />
                )}
            </div>
        );
    }
}

// Global exports for window mounting
window.CombinedScheduleApp = CombinedScheduleApp;

// Mount function for integration
window.mountCombinedScheduleApp = function(container) {
    if (!window.React || !window.ReactDOM) {
        container.innerHTML = '<div style="color:#dc2626;padding:16px">Thiếu React để hiển thị lịch tổng.</div>';
        return null;
    }

    try {
        // Try React 18 API first
        if (ReactDOM.render) {
            ReactDOM.render(React.createElement(CombinedScheduleApp), container);
            return { legacy: true };
        } else if (ReactDOM.createRoot) {
            const root = ReactDOM.createRoot(container);
            root.render(React.createElement(CombinedScheduleApp));
            return root;
        } else {
            container.innerHTML = '<div style="color:#dc2626;padding:16px">Không thể mount React component.</div>';
            return null;
        }
    } catch (error) {
        console.error('[CombinedScheduleApp] Mount error:', error);
        container.innerHTML = '<div style="color:#dc2626;padding:16px">Lỗi mount: ' + (error?.message || error) + '</div>';
        return null;
    }
};

export default CombinedScheduleApp;
