import { useState } from "react";
import { useListServices } from "@workspace/api-client-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Search, Car, Home as HomeIcon, ShoppingBag, Filter } from "lucide-react";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ServiceCategory } from "@workspace/api-client-react/src/generated/api.schemas";

export function Services() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ServiceCategory | "all">("all");
  
  const { data: response, isLoading } = useListServices({
    search: search || undefined,
    category: category !== "all" ? category : undefined,
  });

  const getCategoryIcon = (cat: string) => {
    if (cat === "rental") return <Car className="h-4 w-4 mr-2" />;
    if (cat === "stay") return <HomeIcon className="h-4 w-4 mr-2" />;
    return <ShoppingBag className="h-4 w-4 mr-2" />;
  };

  return (
    <div className="container py-10 px-4 md:px-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Explore Services</h1>
          <p className="text-muted-foreground mt-1">Find the perfect rental, stay, or local product.</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search services..." 
            className="pl-9 h-12"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Tabs value={category} onValueChange={(v) => setCategory(v as any)} className="w-full md:w-auto">
          <TabsList className="h-12 w-full md:w-auto p-1">
            <TabsTrigger value="all" className="h-10 px-6">All</TabsTrigger>
            <TabsTrigger value="rental" className="h-10 px-4"><Car className="h-4 w-4 mr-2" /> Rentals</TabsTrigger>
            <TabsTrigger value="stay" className="h-10 px-4"><HomeIcon className="h-4 w-4 mr-2" /> Stays</TabsTrigger>
            <TabsTrigger value="shopping" className="h-10 px-4"><ShoppingBag className="h-4 w-4 mr-2" /> Shopping</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-80 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : response?.services && response.services.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {response.services.map((service, i) => (
            <motion.div
              key={service.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
            >
              <Link href={`/services/${service.id}`}>
                <Card className="overflow-hidden h-full hover:shadow-lg transition-all cursor-pointer group flex flex-col">
                  <div className="aspect-[4/3] relative bg-muted overflow-hidden">
                    {service.imageUrl ? (
                      <img 
                        src={service.imageUrl} 
                        alt={service.title} 
                        className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" 
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                        No image
                      </div>
                    )}
                    <Badge className="absolute top-3 left-3 bg-background/80 backdrop-blur text-foreground hover:bg-background">
                      {getCategoryIcon(service.category)}
                      <span className="capitalize">{service.category}</span>
                    </Badge>
                  </div>
                  <CardContent className="p-4 flex-1">
                    <h3 className="font-semibold text-lg line-clamp-1 mb-2">{service.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{service.description}</p>
                    <div className="flex items-center text-sm text-muted-foreground mb-2">
                      <span className="truncate">{service.vendorName}</span>
                      <span className="mx-2 flex-shrink-0">•</span>
                      <span className="flex-shrink-0 flex items-center">
                        <span className="text-yellow-500 mr-1">★</span> {service.rating ? service.rating.toFixed(1) : 'New'}
                      </span>
                    </div>
                  </CardContent>
                  <CardFooter className="p-4 pt-0 border-t mt-auto flex items-center justify-between">
                    <div className="font-bold text-lg mt-4">
                      ${service.price}
                      <span className="text-sm font-normal text-muted-foreground ml-1">/{service.priceUnit.replace('per_', '')}</span>
                    </div>
                  </CardFooter>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-muted/20 rounded-xl border border-dashed">
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Search className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No services found</h3>
          <p className="text-muted-foreground max-w-sm mx-auto">
            Try adjusting your search or filters to find what you're looking for.
          </p>
          <Button 
            variant="outline" 
            className="mt-6"
            onClick={() => { setSearch(""); setCategory("all"); }}
          >
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}
