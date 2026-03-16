import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { FileText, Download, Loader2, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

interface AIReportGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: number;
  projectName: string;
  projectDescription: string;
  startDate: string;
  endDate: string;
  status: string;
  progress: number;
  tasks: any[];
  members: any[];
}

export function AIReportGenerator({
  isOpen,
  onClose,
  projectId,
  projectName,
  projectDescription,
  startDate,
  endDate,
  status,
  progress,
  tasks,
  members
}: AIReportGeneratorProps) {
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState('');

  const generateReport = async () => {
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:8088/api/ai/generate-report', {
        projectId,
        projectName,
        projectDescription,
        startDate,
        endDate,
        status,
        progress,
        tasks,
        members
      });

      setReport(response.data.report);
      toast.success('Đã tạo báo cáo thành công!');
    } catch (error) {
      console.error('Failed to generate report:', error);
      toast.error('Không thể tạo báo cáo. Vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  };

  const exportToDocx = () => {
    // Tạo nội dung HTML từ markdown
    const htmlContent = convertMarkdownToHtml(report);
    
    // Tạo blob với định dạng HTML
    const blob = new Blob([`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: 'Times New Roman', serif; line-height: 1.6; padding: 40px; }
          h1 { color: #2563eb; border-bottom: 3px solid #2563eb; padding-bottom: 10px; }
          h2 { color: #1e40af; margin-top: 30px; border-bottom: 2px solid #ddd; padding-bottom: 5px; }
          strong { color: #1f2937; }
          ul { margin-left: 20px; }
          li { margin: 8px 0; }
        </style>
      </head>
      <body>
        ${htmlContent}
      </body>
      </html>
    `], { type: 'application/msword' });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bao_cao_${projectName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success('Đã xuất báo cáo DOCX!');
  };

  const exportToPdf = () => {
    // Tạo nội dung HTML từ markdown
    const htmlContent = convertMarkdownToHtml(report);
    
    // Mở cửa sổ in
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Báo cáo ${projectName}</title>
          <style>
            body { 
              font-family: 'Times New Roman', serif; 
              line-height: 1.6; 
              padding: 40px;
              max-width: 800px;
              margin: 0 auto;
            }
            h1 { 
              color: #2563eb; 
              border-bottom: 3px solid #2563eb; 
              padding-bottom: 10px;
              page-break-after: avoid;
            }
            h2 { 
              color: #1e40af; 
              margin-top: 30px; 
              border-bottom: 2px solid #ddd; 
              padding-bottom: 5px;
              page-break-after: avoid;
            }
            strong { color: #1f2937; }
            ul { margin-left: 20px; }
            li { margin: 8px 0; }
            @media print {
              body { padding: 20px; }
              h1, h2 { page-break-after: avoid; }
              ul, ol { page-break-inside: avoid; }
            }
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
        </html>
      `);
      printWindow.document.close();
      
      // Đợi load xong rồi mới in
      printWindow.onload = () => {
        printWindow.print();
      };
    }
    
    toast.success('Đang mở cửa sổ in PDF...');
  };

  const convertMarkdownToHtml = (markdown: string): string => {
    let html = markdown;
    
    // Convert headers
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    
    // Convert bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Convert lists
    html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    
    // Convert line breaks
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';
    
    // Clean up
    html = html.replace(/<p><h/g, '<h');
    html = html.replace(/<\/h([1-6])><\/p>/g, '</h$1>');
    html = html.replace(/<p><ul>/g, '<ul>');
    html = html.replace(/<\/ul><\/p>/g, '</ul>');
    
    return html;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Báo cáo dự án bằng AI
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!report ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Tạo báo cáo phân tích dự án</h3>
              <p className="text-gray-600 mb-6">
                AI sẽ phân tích toàn bộ quá trình dự án, công việc và hiệu suất thành viên
                để tạo báo cáo chi tiết.
              </p>
              <Button
                onClick={generateReport}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Đang phân tích...
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4 mr-2" />
                    Tạo báo cáo
                  </>
                )}
              </Button>
            </div>
          ) : (
            <>
              <div className="bg-white border rounded-lg p-6 prose prose-sm max-w-none">
                <div 
                  className="whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ 
                    __html: convertMarkdownToHtml(report) 
                  }}
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => {
                    setReport('');
                    onClose();
                  }}
                >
                  Đóng
                </Button>
                <Button
                  variant="outline"
                  onClick={generateReport}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <FileText className="w-4 h-4 mr-2" />
                  )}
                  Tạo lại
                </Button>
                <Button
                  onClick={exportToDocx}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <FileDown className="w-4 h-4 mr-2" />
                  Xuất DOCX
                </Button>
                <Button
                  onClick={exportToPdf}
                  className="bg-red-600 hover:bg-red-700"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Xuất PDF
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
