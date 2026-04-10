import { useListVendorServices } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function VendorServices() {
  const { data: services, isLoading } = useListVendorServices();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "approved": return "bg-green-500/10 text-green-500 border-green-500/20";
      case "rejected": return "bg-red-500/10 text-red-500 border-red-500/20";
      default: return "";
    }
  };

  return (
    <div className="flex-1 p-8 pt-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-3xl font-bold tracking-tight">My Services</h2>
        <Link href="/vendor/services/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" /> Add New Service
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-xl" />)}
        </div>
      ) : services && services.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map(service => (
            <Card key={service.id} className="overflow-hidden flex flex-col">
              <div className="h-32 bg-muted relative">
                {service.imageUrl && (
                  <img src={service.imageUrl} alt={service.title} className="w-full h-full object-cover" />
                )}
                <Badge className={`absolute top-2 right-2 ${getStatusColor(service.status)}`} variant="outline">
                  {service.status}
                </Badge>
              </div>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg line-clamp-1">{service.title}</CardTitle>
                <p className="text-sm text-muted-foreground capitalize">{service.category}</p>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-end">
                <div className="font-bold text-lg mb-4">
                  ${service.price} <span className="text-sm font-normal text-muted-foreground">/{service.priceUnit.replace('per_', '')}</span>
                </div>
                <div className="flex gap-2">
                  <Link href={`/vendor/services/${service.id}/edit`} className="flex-1">
                    <Button variant="outline" className="w-full" size="sm">
                      <Edit className="h-4 w-4 mr-2" /> Edit
                    </Button>
                  </Link>
                  {/* Delete button would go here with confirmation dialog */}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-muted/20 rounded-xl border border-dashed">
          <h3 className="text-xl font-semibold mb-2">No services yet</h3>
          <p className="text-muted-foreground max-w-sm mx-auto mb-6">
            Create your first service listing to start receiving bookings from customers.
          </p>
          <Link href="/vendor/services/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Add Your First Service
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
