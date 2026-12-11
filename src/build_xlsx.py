import json
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
D=json.load(open('demo.json')); H=D['HEADERS']; T=D['T']
order=['NHAN_VIEN','CA_LAM','CHAM_CONG','BAO_CAO','DON_PHEP','BANG_LUONG','NGAY_LE','CAU_HINH','LOG_ZALO']
wb=Workbook(); ws=wb.active; ws.title='HUONG_DAN'
guide=[
 'HỆ THỐNG CHẤM CÔNG TEAM SALE – BOT SEN (BẢN DEMO)',
 '',
 'Dữ liệu trong file này là DỮ LIỆU GIẢ để chạy thử (01/11 – 11/12/2026). Khi dùng thật: xoá các dòng có ghi chú DEMO và dữ liệu ở CHAM_CONG, BAO_CAO, DON_PHEP, LOG_ZALO.',
 '',
 'KHÔNG đổi tên tab và tên cột ở dòng 1 – bot Sen (n8n) và trang quản lý đọc theo đúng tên này.',
 '',
 'NHAN_VIEN – danh sách người dùng. Vai trò: Sale / Quản lý / Sếp. Zalo ID lấy bằng cách nhắn "@Sen id".',
 'CA_LAM – các ca. an_han_phut = số phút muộn vẫn tính đúng giờ. nghi_giua_ca_phut = phút nghỉ trưa bị trừ (ca hành chính).',
 'CHAM_CONG – 1 dòng/người/ngày, do Sen ghi. Quản lý sửa tay thì điền tên + thời gian vào cột sua_tay (khi đó cột cong/phut_ot được ưu tiên).',
 'BAO_CAO – báo cáo cuối ca đã tách số liệu. muc_trong = các mục để trống.',
 'DON_PHEP – đơn phép năm. Trạng thái: Chờ duyệt / Đã duyệt / Từ chối / Đã huỷ.',
 'BANG_LUONG – bảng lương đã chốt từ trang quản lý (Chờ duyệt → Đã duyệt khi sếp nhắn "duyệt lương").',
 'NGAY_LE – ngày lễ hưởng lương; đi làm ngày lễ tính OT ×3. Kiểm tra lại theo thông báo của công ty.',
 'CAU_HINH – mọi quy tắc (OT, ngưỡng công, trọng số xếp loại, giờ gửi báo cáo…). Sửa cột gia_tri.',
 'LOG_ZALO – nhật ký mọi lệnh gửi cho Sen (chỉ ghi thêm, không sửa) – dùng để đối chiếu khi có thắc mắc.',
]
for i,t in enumerate(guide,1):
    ws.cell(i,1,t)
ws['A1'].font=Font(bold=True,size=14,color='1F5130'); ws.column_dimensions['A'].width=140
hdr_fill=PatternFill('solid',fgColor='1F5130'); hdr_font=Font(bold=True,color='FFFFFF')
for name in order:
    w=wb.create_sheet(name); cols=H[name]
    for j,h in enumerate(cols,1):
        c=w.cell(1,j,h); c.fill=hdr_fill; c.font=hdr_font
    for i,row in enumerate(T[name],2):
        for j,h in enumerate(cols,1):
            v=row.get(h,'')
            if v is None: v=''
            c=w.cell(i,j)
            if isinstance(v,(int,float)) and not isinstance(v,bool): c.value=v
            else:
                c.value=str(v); c.number_format='@'
    w.freeze_panes='A2'
    for j,h in enumerate(cols,1):
        width=max(10,min(38,len(h)+4))
        if h in ('noi_dung_goc','noi_dung','ly_do_chua_chot','cau_hoi_khach','task','mo_ta','de_xuat'): width=40
        if h in ('gio_vao','gio_ra','thoi_gian','thoi_gian_gui','ngay_tao'): width=17
        w.column_dimensions[get_column_letter(j)].width=width
        # cả cột ngày/giờ dạng text
        if h in ('ngay','gio_vao','gio_ra','thoi_gian','thoi_gian_gui','ngay_tao','tu_ngay','den_ngay','thoi_gian_duyet','ngay_vao_lam','gio_bat_dau','gio_ket_thuc','zalo_id','chat_id','ky','key','sua_tay','da_gui_sep','thoi_gian_chot','da_nhac'):
            for i in range(2,1000):
                w.cell(i,j).number_format='@'
wb.save('SenChamCong.xlsx'); print('ok')
