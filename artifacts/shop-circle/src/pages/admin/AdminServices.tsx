import { useListAdminServices, useApproveService, getListAdminServicesQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Check, X } from "lucide-react";

export function AdminServices() {
  const { data: services, isLoading } = useListAdminServices();
  const approveService = useApproveService();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleApproval = (serviceId: string, status: "approved"|"rejected") => {
    approveService.mutate(
      { serviceId, data: { status } },
      {
        onSuccess: () => {
          toast({ title: `Service ${status}` });
          queryClient.invalidateQueries({ queryKey: getListAdminServicesQueryKey() });
        },
        onError: (err) => {
          toast({ title: "Action failed", description: err.message, variant: "destructive" });
        }
      }
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending": return <Badge variant="outline" className="text-yellow-500 border-yellow-500/50">Pending</Badge>;
      case "approved": return <Badge variant="outline" className="text-green-500 border-green-500/50">Approved</Badge>;
      case "rejected": return <Badge variant="outline" className="text-red-500 border-red-500/50">Rejected</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="flex-1 p-8 pt-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-3xl font-bold tracking-tight">Services Management</h2>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : services && services.length > 0 ? (
              services.map((service) => (
                <TableRow key={service.id}>
                  <TableCell className="font-medium max-w-[200px] truncate" title={service.title}>
                    {service.title}
                  </TableCell>
                  <TableCell>{service.vendorName}</TableCell>
                  <TableCell><span className="capitalize">{service.category}</span></TableCell>
                  <TableCell>${service.price}/{service.priceUnit.replace('per_', '')}</TableCell>
                  <TableCell>{getStatusBadge(service.status)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(service.createdAt), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    {service.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" className="text-green-600 border-green-600 hover:bg-green-50" onClick={() => handleApproval(service.id, "approved")}>
                          <Check className="h-4 w-4 mr-1" /> Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-red-600 border-red-600 hover:bg-red-50" onClick={() => handleApproval(service.id, "rejected")}>
                          <X className="h-4 w-4 mr-1" /> Reject
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No services found</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
